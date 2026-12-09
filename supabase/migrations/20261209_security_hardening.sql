-- 1. Add missing lifetime counter columns (previously timed out) and backfill
alter table public.profiles
  add column if not exists ads_created_count int not null default 0,
  add column if not exists services_created_count int not null default 0;

update public.profiles p
set
  ads_created_count = (select count(*) from public.listings l where l.user_id = p.id and l.type = 'ad'),
  services_created_count = (select count(*) from public.listings l where l.user_id = p.id and l.type = 'service');

-- 2. Lifetime counter trigger (never decremented on delete)
create or replace function public.increment_listing_counters()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if new.type = 'ad' then
    update public.profiles set ads_created_count = ads_created_count + 1 where id = new.user_id;
  elsif new.type = 'service' then
    update public.profiles set services_created_count = services_created_count + 1 where id = new.user_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_increment_listing_counters on public.listings;
create trigger trg_increment_listing_counters
  after insert on public.listings
  for each row execute function public.increment_listing_counters();

-- 3. Prevent privilege escalation on profiles (block self-upgrading plan or resetting counters via PostgREST)
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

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
    elsif tg_op = 'UPDATE' then
      if new.plan is distinct from old.plan
         or new.ads_created_count is distinct from old.ads_created_count
         or new.services_created_count is distinct from old.services_created_count then
        raise exception 'Modifying plan or quota counters is forbidden';
      end if;
      new.id := old.id;
      new.email := old.email;
      new.created_at := old.created_at;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_columns on public.profiles;
create trigger trg_protect_profile_columns
  before insert or update on public.profiles
  for each row execute function public.protect_profile_columns();

-- 4. Enforce tariff limits & category-type integrity at DB level on listings (blocks direct PostgREST bypass)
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
  v_total_count int;
  v_img_count int;
begin
  select type into v_cat_type from public.categories where id = new.category_id;
  if v_cat_type is null or v_cat_type <> new.type then
    raise exception 'Category does not match listing type';
  end if;

  if current_user in ('authenticated', 'anon') then
    select plan, ads_created_count, services_created_count
      into v_plan, v_ads_created, v_services_created
      from public.profiles
      where id = new.user_id;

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

drop trigger if exists trg_enforce_listing_plan_limits on public.listings;
create trigger trg_enforce_listing_plan_limits
  before insert or update on public.listings
  for each row execute function public.enforce_listing_plan_limits();

-- 5. Column-level SELECT hardening to prevent PII scraping (email & phone)
revoke select on public.profiles from anon, authenticated;
grant select (id, full_name, avatar_url, city, plan, created_at, updated_at) on public.profiles to anon;
grant select (id, full_name, avatar_url, phone, city, plan, ads_created_count, services_created_count, created_at, updated_at) on public.profiles to authenticated;

revoke select on public.listings from anon;
grant select (id, user_id, category_id, type, title, description, price, currency, location, contact_type, images, status, created_at, updated_at) on public.listings to anon;

-- 6. Fix Supabase Security Advisor warnings (search_path & SECURITY DEFINER RPC exposure)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.increment_listing_counters() from public, anon, authenticated;
revoke execute on function public.enforce_listing_plan_limits() from public, anon, authenticated;
