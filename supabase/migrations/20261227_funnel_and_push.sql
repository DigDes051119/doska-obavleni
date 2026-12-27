-- Kido Desk Marketing Funnel + PWA Web Push Migration

create extension if not exists pgcrypto;

-- 1. Tables
create table if not exists public.funnel_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text,
  telegram_chat_id bigint,
  telegram_username text,
  user_id uuid references public.profiles(id) on delete set null,
  segment text not null default 'parent' check (segment in ('parent', 'business')),
  source text not null default 'popup',
  status text not null default 'active' check (status in ('active', 'unsubscribed', 'dormant')),
  welcome_sent_at timestamptz,
  nudge_2h_sent_at timestamptz,
  nudge_24h_sent_at timestamptz,
  last_digest_sent_at timestamptz,
  last_reengage_sent_at timestamptz,
  last_active_at timestamptz not null default now(),
  unsubscribe_token text not null default encode(gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_funnel_subscribers_email_unique
  on public.funnel_subscribers (lower(email))
  where email is not null;

create unique index if not exists idx_funnel_subscribers_tg_unique
  on public.funnel_subscribers (telegram_chat_id)
  where telegram_chat_id is not null;

create unique index if not exists idx_funnel_subscribers_unsub_token
  on public.funnel_subscribers (unsubscribe_token);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_id uuid references public.profiles(id) on delete set null,
  subscriber_id uuid references public.funnel_subscribers(id) on delete set null,
  segment text not null default 'parent' check (segment in ('parent', 'business')),
  is_standalone boolean not null default false,
  user_agent text,
  active boolean not null default true,
  last_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.funnel_logs (
  id bigint generated always as identity primary key,
  subscriber_id uuid references public.funnel_subscribers(id) on delete cascade,
  channel text not null,
  event_type text not null,
  status text not null,
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists idx_funnel_logs_created_at
  on public.funnel_logs (created_at desc);

-- 2. Lock down direct table access via RLS
alter table public.funnel_subscribers enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.funnel_logs enable row level security;

revoke all on table public.funnel_subscribers from anon, authenticated;
revoke all on table public.push_subscriptions from anon, authenticated;
revoke all on table public.funnel_logs from anon, authenticated;

-- 3. Backfill existing profiles into funnel_subscribers
insert into public.funnel_subscribers (email, user_id, segment, source, status, last_active_at, created_at)
select
  lower(trim(p.email)),
  p.id,
  case
    when coalesce(p.services_created_count, 0) > 0 or coalesce(p.ads_created_count, 0) >= 3 then 'business'
    else 'parent'
  end,
  'profile_backfill',
  'active',
  coalesce(p.updated_at, p.created_at, now()),
  coalesce(p.created_at, now())
from public.profiles p
where p.email is not null and trim(p.email) <> ''
on conflict (lower(email)) where email is not null do update
set
  user_id = coalesce(public.funnel_subscribers.user_id, excluded.user_id),
  segment = case
    when excluded.segment = 'business' then 'business'
    else public.funnel_subscribers.segment
  end,
  updated_at = now();

-- 4. Auto-sync new profiles into funnel_subscribers
create or replace function public.sync_profile_to_funnel()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is not null and trim(new.email) <> '' then
    insert into public.funnel_subscribers (email, user_id, segment, source, status, last_active_at)
    values (lower(trim(new.email)), new.id, 'parent', 'google_signup', 'active', now())
    on conflict (lower(email)) where email is not null do update
    set
      user_id = coalesce(public.funnel_subscribers.user_id, excluded.user_id),
      last_active_at = now(),
      status = case
        when public.funnel_subscribers.status = 'dormant' then 'active'
        else public.funnel_subscribers.status
      end,
      updated_at = now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_profile_to_funnel on public.profiles;
create trigger trg_sync_profile_to_funnel
  after insert on public.profiles
  for each row execute function public.sync_profile_to_funnel();

-- 5. Public RPCs
create or replace function public.funnel_subscribe(
  p_email text,
  p_segment text default 'parent',
  p_source text default 'popup',
  p_user_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_segment text := case when p_segment = 'business' then 'business' else 'parent' end;
  v_source text := left(coalesce(nullif(trim(p_source), ''), 'popup'), 64);
  v_row public.funnel_subscribers;
  v_is_new boolean := false;
begin
  if v_email = '' or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Invalid email';
  end if;

  select * into v_row
  from public.funnel_subscribers
  where lower(email) = v_email
  limit 1;

  if v_row.id is null then
    v_is_new := true;
    insert into public.funnel_subscribers (email, user_id, segment, source, status, last_active_at)
    values (v_email, p_user_id, v_segment, v_source, 'active', now())
    returning * into v_row;
  else
    update public.funnel_subscribers
    set
      user_id = coalesce(user_id, p_user_id),
      segment = v_segment,
      status = 'active',
      last_active_at = now(),
      updated_at = now()
    where id = v_row.id
    returning * into v_row;
  end if;

  return jsonb_build_object(
    'id', v_row.id,
    'email', v_row.email,
    'segment', v_row.segment,
    'status', v_row.status,
    'unsubscribe_token', v_row.unsubscribe_token,
    'welcome_sent_at', v_row.welcome_sent_at,
    'is_new', v_is_new
  );
end;
$$;

grant execute on function public.funnel_subscribe(text, text, text, uuid) to anon, authenticated;

create or replace function public.funnel_unsubscribe_by_token(p_token text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  update public.funnel_subscribers
  set status = 'unsubscribed', updated_at = now()
  where unsubscribe_token = trim(coalesce(p_token, ''));
  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$$;

grant execute on function public.funnel_unsubscribe_by_token(text) to anon, authenticated;

create or replace function public.push_upsert_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_segment text default 'parent',
  p_is_standalone boolean default false,
  p_user_agent text default null,
  p_user_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_endpoint text := trim(coalesce(p_endpoint, ''));
  v_segment text := case when p_segment = 'business' then 'business' else 'parent' end;
  v_sub_id uuid;
  v_push public.push_subscriptions;
begin
  if v_endpoint = '' or trim(coalesce(p_p256dh, '')) = '' or trim(coalesce(p_auth, '')) = '' then
    raise exception 'Invalid push subscription';
  end if;

  if p_user_id is not null then
    select id into v_sub_id
    from public.funnel_subscribers
    where user_id = p_user_id
    limit 1;
  end if;

  insert into public.push_subscriptions (
    endpoint, p256dh, auth, user_id, subscriber_id, segment, is_standalone, user_agent, active, updated_at
  )
  values (
    v_endpoint, trim(p_p256dh), trim(p_auth), p_user_id, v_sub_id, v_segment,
    coalesce(p_is_standalone, false), left(coalesce(p_user_agent, ''), 300), true, now()
  )
  on conflict (endpoint) do update
  set
    p256dh = excluded.p256dh,
    auth = excluded.auth,
    user_id = coalesce(excluded.user_id, public.push_subscriptions.user_id),
    subscriber_id = coalesce(excluded.subscriber_id, public.push_subscriptions.subscriber_id),
    segment = excluded.segment,
    is_standalone = excluded.is_standalone,
    user_agent = excluded.user_agent,
    active = true,
    updated_at = now()
  returning * into v_push;

  return jsonb_build_object(
    'id', v_push.id,
    'segment', v_push.segment,
    'is_standalone', v_push.is_standalone,
    'active', v_push.active
  );
end;
$$;

grant execute on function public.push_upsert_subscription(text, text, text, text, boolean, text, uuid) to anon, authenticated;

create or replace function public.push_remove_subscription(p_endpoint text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  update public.push_subscriptions
  set active = false, updated_at = now()
  where endpoint = trim(coalesce(p_endpoint, ''));
  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$$;

grant execute on function public.push_remove_subscription(text) to anon, authenticated;

-- 6. Secret-protected Admin / Webhook RPCs
create or replace function public.funnel_upsert_telegram(
  p_secret text,
  p_chat_id bigint,
  p_username text default null,
  p_segment text default 'parent',
  p_status text default 'active'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_segment text := case when p_segment = 'business' then 'business' else 'parent' end;
  v_status text := case when p_status in ('active', 'unsubscribed', 'dormant') then p_status else 'active' end;
  v_row public.funnel_subscribers;
begin
  if p_secret <> 'kido_adm_051119_Dk_sec' then
    raise exception 'Unauthorized';
  end if;

  insert into public.funnel_subscribers (telegram_chat_id, telegram_username, segment, source, status, last_active_at)
  values (p_chat_id, nullif(trim(coalesce(p_username, '')), ''), v_segment, 'telegram_bot', v_status, now())
  on conflict (telegram_chat_id) where telegram_chat_id is not null do update
  set
    telegram_username = coalesce(nullif(trim(coalesce(excluded.telegram_username, '')), ''), public.funnel_subscribers.telegram_username),
    segment = v_segment,
    status = v_status,
    last_active_at = now(),
    updated_at = now()
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'telegram_chat_id', v_row.telegram_chat_id,
    'segment', v_row.segment,
    'status', v_row.status,
    'unsubscribe_token', v_row.unsubscribe_token
  );
end;
$$;

grant execute on function public.funnel_upsert_telegram(text, bigint, text, text, text) to anon, authenticated;

create or replace function public.admin_get_funnel_overview(p_secret text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if p_secret <> 'kido_adm_051119_Dk_sec' then
    raise exception 'Unauthorized';
  end if;

  select jsonb_build_object(
    'totalSubscribers', (select count(*) from public.funnel_subscribers),
    'activeSubscribers', (select count(*) from public.funnel_subscribers where status = 'active'),
    'parentCount', (select count(*) from public.funnel_subscribers where status = 'active' and segment = 'parent'),
    'businessCount', (select count(*) from public.funnel_subscribers where status = 'active' and segment = 'business'),
    'emailCount', (select count(*) from public.funnel_subscribers where status = 'active' and email is not null),
    'telegramCount', (select count(*) from public.funnel_subscribers where status = 'active' and telegram_chat_id is not null),
    'dormantCount', (select count(*) from public.funnel_subscribers where status = 'dormant'),
    'unsubscribedCount', (select count(*) from public.funnel_subscribers where status = 'unsubscribed'),
    'welcomeSentCount', (select count(*) from public.funnel_subscribers where welcome_sent_at is not null),
    'pushActiveCount', (select count(*) from public.push_subscriptions where active = true),
    'pushStandaloneCount', (select count(*) from public.push_subscriptions where active = true and is_standalone = true),
    'pushParentCount', (select count(*) from public.push_subscriptions where active = true and segment = 'parent'),
    'pushBusinessCount', (select count(*) from public.push_subscriptions where active = true and segment = 'business'),
    'recentLogs', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', l.id,
        'subscriber_id', l.subscriber_id,
        'channel', l.channel,
        'event_type', l.event_type,
        'status', l.status,
        'detail', l.detail,
        'created_at', l.created_at
      ))
      from (
        select * from public.funnel_logs order by created_at desc limit 25
      ) l
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

grant execute on function public.admin_get_funnel_overview(text) to anon, authenticated;

create or replace function public.admin_get_funnel_targets(p_secret text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if p_secret <> 'kido_adm_051119_Dk_sec' then
    raise exception 'Unauthorized';
  end if;

  select jsonb_build_object(
    'subscribers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'email', s.email,
        'telegram_chat_id', s.telegram_chat_id,
        'telegram_username', s.telegram_username,
        'user_id', s.user_id,
        'segment', s.segment,
        'source', s.source,
        'status', s.status,
        'welcome_sent_at', s.welcome_sent_at,
        'nudge_2h_sent_at', s.nudge_2h_sent_at,
        'nudge_24h_sent_at', s.nudge_24h_sent_at,
        'last_digest_sent_at', s.last_digest_sent_at,
        'last_reengage_sent_at', s.last_reengage_sent_at,
        'last_active_at', s.last_active_at,
        'unsubscribe_token', s.unsubscribe_token,
        'created_at', s.created_at,
        'plan', coalesce(p.plan::text, 'free'),
        'listings_count', coalesce((select count(*) from public.listings l where l.user_id = s.user_id), 0),
        'max_listing_views', coalesce((select max(l.views_count) from public.listings l where l.user_id = s.user_id), 0)
      ))
      from public.funnel_subscribers s
      left join public.profiles p on p.id = s.user_id
      where s.status = 'active'
    ), '[]'::jsonb),
    'pushSubscriptions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', ps.id,
        'endpoint', ps.endpoint,
        'p256dh', ps.p256dh,
        'auth', ps.auth,
        'user_id', ps.user_id,
        'subscriber_id', ps.subscriber_id,
        'segment', ps.segment,
        'is_standalone', ps.is_standalone
      ))
      from public.push_subscriptions ps
      where ps.active = true
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

grant execute on function public.admin_get_funnel_targets(text) to anon, authenticated;

create or replace function public.admin_record_funnel_event(
  p_secret text,
  p_subscriber_id uuid,
  p_channel text,
  p_event_type text,
  p_status text,
  p_detail text default null,
  p_mark_column text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_secret <> 'kido_adm_051119_Dk_sec' then
    raise exception 'Unauthorized';
  end if;

  insert into public.funnel_logs (subscriber_id, channel, event_type, status, detail)
  values (p_subscriber_id, left(p_channel, 32), left(p_event_type, 64), left(p_status, 32), left(coalesce(p_detail, ''), 400));

  if p_subscriber_id is not null and p_status = 'sent' then
    if p_mark_column = 'welcome_sent_at' then
      update public.funnel_subscribers set welcome_sent_at = now(), updated_at = now() where id = p_subscriber_id;
    elsif p_mark_column = 'nudge_2h_sent_at' then
      update public.funnel_subscribers set nudge_2h_sent_at = now(), updated_at = now() where id = p_subscriber_id;
    elsif p_mark_column = 'nudge_24h_sent_at' then
      update public.funnel_subscribers set nudge_24h_sent_at = now(), updated_at = now() where id = p_subscriber_id;
    elsif p_mark_column = 'last_digest_sent_at' then
      update public.funnel_subscribers set last_digest_sent_at = now(), updated_at = now() where id = p_subscriber_id;
    elsif p_mark_column = 'last_reengage_sent_at' then
      update public.funnel_subscribers set last_reengage_sent_at = now(), updated_at = now() where id = p_subscriber_id;
    end if;
  end if;
end;
$$;

grant execute on function public.admin_record_funnel_event(text, uuid, text, text, text, text, text) to anon, authenticated;

create or replace function public.admin_mark_dormant(p_secret text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  if p_secret <> 'kido_adm_051119_Dk_sec' then
    raise exception 'Unauthorized';
  end if;

  update public.funnel_subscribers
  set status = 'dormant', updated_at = now()
  where status = 'active'
    and last_active_at < now() - interval '90 days';
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

grant execute on function public.admin_mark_dormant(text) to anon, authenticated;

create or replace function public.admin_deactivate_push(p_secret text, p_endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_secret <> 'kido_adm_051119_Dk_sec' then
    raise exception 'Unauthorized';
  end if;

  update public.push_subscriptions
  set active = false, updated_at = now()
  where endpoint = trim(coalesce(p_endpoint, ''));
end;
$$;

grant execute on function public.admin_deactivate_push(text, text) to anon, authenticated;
