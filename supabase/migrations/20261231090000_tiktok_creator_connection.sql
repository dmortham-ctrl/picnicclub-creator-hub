-- The one creator account that authorized our app for the Affiliate Creator API. The server encrypts the tokens before saving them.
create table public.tiktok_creator_connection (
  id boolean primary key default true check (id),
  account_name text,
  scopes text[] not null default '{}',
  tokens text not null,
  access_expires_at timestamptz not null,
  refresh_expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);
alter table public.tiktok_creator_connection enable row level security;
create policy "admin manages tiktok creator connection"
  on public.tiktok_creator_connection for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
