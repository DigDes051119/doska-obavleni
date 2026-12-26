grant insert on table public.page_visits to anon, authenticated;
grant select, insert, update, delete on table public.page_visits to service_role;

do $$
begin
  if exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'page_visits_id_seq'
  ) then
    execute 'grant usage, select on sequence public.page_visits_id_seq to anon, authenticated, service_role';
  end if;
end $$;
