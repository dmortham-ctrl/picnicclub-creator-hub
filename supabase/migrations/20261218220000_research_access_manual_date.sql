-- A manual grant never expires; it is stored as a far-future date because 'infinity' cannot be read as a date by the
-- panel's JavaScript.
update public.research_access set valid_until = '9999-12-31 00:00:00+00' where valid_until = 'infinity';

create or replace function public.research_admin_grant(p_user_id uuid, p_handle text)
returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if exists (select 1 from public.research_access a where lower(a.tiktok_handle) = lower(p_handle) and a.user_id <> p_user_id and a.valid_until > now()) then
    return 'taken';
  end if;
  delete from public.research_access a where lower(a.tiktok_handle) = lower(p_handle) and a.user_id <> p_user_id;
  insert into public.research_access (user_id, tiktok_handle, verified_at, last_checked_at, valid_until, manual)
  values (p_user_id, lower(p_handle), now(), now(), '9999-12-31 00:00:00+00', true)
  on conflict (user_id) do update
    set tiktok_handle = excluded.tiktok_handle, verified_at = now(), last_checked_at = now(), valid_until = '9999-12-31 00:00:00+00', manual = true;
  return 'ok';
end;
$$;
