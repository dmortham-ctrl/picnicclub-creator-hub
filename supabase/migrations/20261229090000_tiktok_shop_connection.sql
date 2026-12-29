-- The one TikTok Shop that authorized our app for the Analytics API. The server encrypts the tokens before saving them.
create table public.tiktok_shop_connection (
  id boolean primary key default true check (id),
  shop_name text not null,
  shop_region text,
  shop_cipher text not null,
  tokens text not null,
  access_expires_at timestamptz not null,
  refresh_expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);
alter table public.tiktok_shop_connection enable row level security;
create policy "admin manages tiktok shop connection"
  on public.tiktok_shop_connection for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
