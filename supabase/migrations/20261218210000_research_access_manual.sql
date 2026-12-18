-- Some TikTok accounts cannot be read by the server at all (TikTok hides them from visitors who are not signed in),
-- so the automatic check can never pass for them. An admin can open Riset for such a member by hand after looking
-- at the bio. A manual grant does not expire and the automatic check leaves it alone; only an admin ends it.

alter table public.research_access add column manual boolean not null default false;

-- Admin only (checked on the signed-in user, not with the shared secret).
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
  values (p_user_id, lower(p_handle), now(), now(), 'infinity', true)
  on conflict (user_id) do update
    set tiktok_handle = excluded.tiktok_handle, verified_at = now(), last_checked_at = now(), valid_until = 'infinity', manual = true;
  return 'ok';
end;
$$;
revoke all on function public.research_admin_grant(uuid, text) from public, anon;
grant execute on function public.research_admin_grant(uuid, text) to authenticated;

create or replace function public.research_admin_revoke(p_user_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from public.research_access where user_id = p_user_id;
end;
$$;
revoke all on function public.research_admin_revoke(uuid) from public, anon;
grant execute on function public.research_admin_revoke(uuid) to authenticated;

-- The automatic functions never touch a manual grant.
create or replace function public.research_grant_access(p_secret text, p_user_id uuid, p_handle text, p_days int)
returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  if exists (select 1 from public.research_access a where a.user_id = p_user_id and a.manual) then return 'ok'; end if;
  if exists (select 1 from public.research_access a where lower(a.tiktok_handle) = lower(p_handle) and a.user_id <> p_user_id and a.valid_until > now()) then
    return 'taken';
  end if;
  delete from public.research_access a where lower(a.tiktok_handle) = lower(p_handle) and a.user_id <> p_user_id;
  insert into public.research_access (user_id, tiktok_handle, verified_at, last_checked_at, valid_until)
  values (p_user_id, lower(p_handle), now(), now(), now() + make_interval(days => p_days))
  on conflict (user_id) do update
    set tiktok_handle = excluded.tiktok_handle, last_checked_at = now(), valid_until = excluded.valid_until,
        verified_at = case when public.research_access.valid_until > now() and public.research_access.tiktok_handle = excluded.tiktok_handle then public.research_access.verified_at else now() end;
  return 'ok';
end;
$$;

create or replace function public.research_revoke_access(p_secret text, p_user_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.research_access set valid_until = now(), last_checked_at = now() where user_id = p_user_id and not manual;
end;
$$;
