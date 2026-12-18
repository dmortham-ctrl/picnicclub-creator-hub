-- Riset Produk is for members who show their Picnic Club page in their TikTok bio (18 December 2026, at the admin's
-- request). The server reads the member's TikTok bio, and only when picnicclub.id/@username is in it does it ask this
-- file's function to open access for a while. Admins always have access. The rule is enforced here, on the data, so
-- the panel's own pages and any direct API call see the same thing.

create table public.research_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tiktok_handle text not null,
  verified_at timestamptz not null default now(),
  last_checked_at timestamptz not null default now(),
  valid_until timestamptz not null
);
create unique index research_access_handle on public.research_access (lower(tiktok_handle));

alter table public.research_access enable row level security;

-- A member sees only their own row (to know what to show); every write goes through the functions below.
create policy "members read own research access"
  on public.research_access for select to authenticated
  using (user_id = auth.uid());

create policy "admin reads research access"
  on public.research_access for select to authenticated
  using (public.is_admin());

create or replace function public.has_research_access() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin()
    or exists (select 1 from public.research_access a where a.user_id = auth.uid() and a.valid_until > now());
$$;
revoke all on function public.has_research_access() from public, anon;
grant execute on function public.has_research_access() to authenticated;

-- Called by the server after it has read the bio. The shared secret is the one the research pipeline already uses.
create or replace function public.research_grant_access(p_secret text, p_user_id uuid, p_handle text, p_days int)
returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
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
revoke all on function public.research_grant_access(text, uuid, text, int) from public, anon, authenticated;
grant execute on function public.research_grant_access(text, uuid, text, int) to anon, authenticated;

-- The bio was read and the link is gone: access ends now.
create or replace function public.research_revoke_access(p_secret text, p_user_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.research_access set valid_until = now(), last_checked_at = now() where user_id = p_user_id;
end;
$$;
revoke all on function public.research_revoke_access(text, uuid) from public, anon, authenticated;
grant execute on function public.research_revoke_access(text, uuid) to anon, authenticated;

-- The member reads now need access.
drop policy "members read research products" on public.research_products;
create policy "members read research products"
  on public.research_products for select to authenticated
  using (public.has_research_access() and source in ('tiktok-partner-center', 'shopee-mcn'));

drop policy "members read research snapshots" on public.research_snapshots;
create policy "members read research snapshots"
  on public.research_snapshots for select to authenticated
  using (public.has_research_access() and exists (select 1 from public.research_products p where p.id = product_id));

drop policy "members read research keywords" on public.research_keywords;
create policy "members read research keywords"
  on public.research_keywords for select to authenticated
  using (public.has_research_access());

drop policy "members read research market" on public.research_market;
create policy "members read research market"
  on public.research_market for select to authenticated
  using (public.has_research_access());
