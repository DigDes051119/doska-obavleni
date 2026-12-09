alter table public.profiles
  add column if not exists ads_created_count int not null default 0,
  add column if not exists services_created_count int not null default 0;

update public.profiles p
set
  ads_created_count = (select count(*) from public.listings l where l.user_id = p.id and l.type = 'ad'),
  services_created_count = (select count(*) from public.listings l where l.user_id = p.id and l.type = 'service');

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
