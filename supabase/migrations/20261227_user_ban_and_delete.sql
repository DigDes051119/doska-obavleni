-- 1. Add ban columns to profiles
alter table public.profiles
  add column if not exists is_banned boolean not null default false,
  add column if not exists ban_reason text,
  add column if not exists banned_at timestamptz;

-- 2. Allow authenticated users to read their own ban status fields
grant select (id, full_name, avatar_url, phone, city, plan, ads_created_count, services_created_count, is_banned, ban_reason, banned_at, created_at, updated_at)
  on public.profiles to authenticated;

-- 3. Protect ban columns from client-side tampering
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.plan := 'free';
      new.ads_created_count := 0;
      new.services_created_count := 0;
      new.is_banned := false;
      new.ban_reason := null;
      new.banned_at := null;
    elsif tg_op = 'UPDATE' then
      if new.plan is distinct from old.plan
         or new.ads_created_count is distinct from old.ads_created_count
         or new.services_created_count is distinct from old.services_created_count
         or new.is_banned is distinct from old.is_banned
         or new.ban_reason is distinct from old.ban_reason
         or new.banned_at is distinct from old.banned_at then
        raise exception 'Modifying plan, quota counters, or ban status is forbidden';
      end if;
      new.id := old.id;
      new.email := old.email;
      new.created_at := old.created_at;
    end if;
  end if;
  return new;
end;
$$;

-- 4. Block banned users from creating or editing listings at DB level
create or replace function public.enforce_listing_plan_limits()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  v_cat_type public.listing_type;
  v_plan public.user_plan;
  v_ads_created int;
  v_services_created int;
  v_is_banned boolean;
  v_total_count int;
  v_img_count int;
begin
  select type into v_cat_type from public.categories where id = new.category_id;
  if v_cat_type is null or v_cat_type <> new.type then
    raise exception 'Category does not match listing type';
  end if;

  if current_user in ('authenticated', 'anon') then
    select plan, ads_created_count, services_created_count, is_banned
      into v_plan, v_ads_created, v_services_created, v_is_banned
      from public.profiles
      where id = new.user_id;

    if coalesce(v_is_banned, false) then
      raise exception 'Account is banned';
    end if;

    v_plan := coalesce(v_plan, 'free');
    v_ads_created := coalesce(v_ads_created, 0);
    v_services_created := coalesce(v_services_created, 0);
    v_img_count := coalesce(cardinality(new.images), 0);

    if v_plan = 'free' and v_img_count > 3 then
      raise exception 'Free plan allows up to 3 photos';
    elsif v_img_count > 8 then
      raise exception 'Maximum 8 photos allowed';
    end if;

    if tg_op = 'INSERT' then
      if v_plan = 'free' then
        if new.type = 'ad' and v_ads_created >= 2 then
          raise exception 'Free plan ad limit reached';
        elsif new.type = 'service' and v_services_created >= 1 then
          raise exception 'Free plan service limit reached';
        end if;
      elsif v_plan = 'pro' then
        select count(*) into v_total_count from public.listings where user_id = new.user_id;
        if v_total_count >= 25 then
          raise exception 'Pro plan listing limit reached';
        end if;
      end if;
    elsif tg_op = 'UPDATE' then
      new.id := old.id;
      new.user_id := old.user_id;
      new.created_at := old.created_at;
      if v_plan = 'free' then
        raise exception 'Editing is not allowed on Free plan';
      end if;
    end if;
  end if;

  return new;
end;
$$;

-- 5. Expand admin_get_users to include ban fields
drop function if exists public.admin_get_users(text);
create or replace function public.admin_get_users(p_secret text)
returns table(
  id uuid,
  email text,
  full_name text,
  avatar_url text,
  phone text,
  city text,
  plan public.user_plan,
  ads_created_count integer,
  services_created_count integer,
  is_banned boolean,
  ban_reason text,
  banned_at timestamp with time zone,
  created_at timestamp with time zone
)
language plpgsql
security definer
set search_path to ''
as $$
begin
  if p_secret <> 'kido_adm_051119_Dk_sec' then
    raise exception 'Unauthorized';
  end if;
  return query
  select
    p.id, p.email, p.full_name, p.avatar_url, p.phone, p.city, p.plan,
    p.ads_created_count, p.services_created_count,
    p.is_banned, p.ban_reason, p.banned_at,
    p.created_at
  from public.profiles p
  order by p.created_at desc;
end;
$$;

-- 6. Admin ban / unban user RPC (archives active listings when banning)
create or replace function public.admin_set_user_ban(
  p_secret text,
  p_user_id uuid,
  p_banned boolean,
  p_reason text default null
)
returns table(
  id uuid,
  email text,
  full_name text,
  is_banned boolean,
  ban_reason text,
  banned_at timestamp with time zone
)
language plpgsql
security definer
set search_path to ''
as $$
begin
  if p_secret <> 'kido_adm_051119_Dk_sec' then
    raise exception 'Unauthorized';
  end if;

  if coalesce(p_banned, false) then
    update public.listings
    set status = 'archived', updated_at = now()
    where user_id = p_user_id and status = 'active';
  end if;

  return query
  update public.profiles p
  set
    is_banned = coalesce(p_banned, false),
    ban_reason = case
      when coalesce(p_banned, false) then nullif(left(trim(coalesce(p_reason, '')), 500), '')
      else null
    end,
    banned_at = case
      when coalesce(p_banned, false) then now()
      else null
    end,
    updated_at = now()
  where p.id = p_user_id
  returning p.id, p.email, p.full_name, p.is_banned, p.ban_reason, p.banned_at;
end;
$$;

-- 7. Admin delete user RPC
create or replace function public.admin_delete_user(
  p_secret text,
  p_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_deleted_profiles int := 0;
  v_deleted_auth int := 0;
begin
  if p_secret <> 'kido_adm_051119_Dk_sec' then
    raise exception 'Unauthorized';
  end if;

  delete from public.push_subscriptions where user_id = p_user_id;
  delete from public.funnel_subscribers where user_id = p_user_id;

  delete from public.profiles where id = p_user_id;
  get diagnostics v_deleted_profiles = row_count;

  delete from auth.users where id = p_user_id;
  get diagnostics v_deleted_auth = row_count;

  return (v_deleted_profiles + v_deleted_auth) > 0;
end;
$$;

-- 8. Self-service account deletion RPC for authenticated users
create or replace function public.delete_own_account()
returns boolean
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;

  delete from public.push_subscriptions where user_id = v_uid;
  delete from public.funnel_subscribers where user_id = v_uid;
  delete from public.profiles where id = v_uid;
  delete from auth.users where id = v_uid;

  return true;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
