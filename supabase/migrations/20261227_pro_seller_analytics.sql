create or replace function public.get_my_listing_visits(p_since timestamptz)
returns table (
  visitor_id text,
  path text,
  device text,
  os text,
  browser text,
  referrer text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return;
  end if;

  return query
  select
    pv.visitor_id,
    pv.path,
    pv.device,
    pv.os,
    pv.browser,
    pv.referrer,
    pv.created_at
  from public.page_visits pv
  where pv.created_at >= p_since
    and (
      pv.path = '/users/' || v_uid::text
      or pv.path in (
        select '/listings/' || l.id::text
        from public.listings l
        where l.user_id = v_uid
      )
    )
  order by pv.created_at desc
  limit 20000;
end;
$$;

grant execute on function public.get_my_listing_visits(timestamptz) to authenticated;
