-- Estimated TikTok Shop sales of an account's best-selling videos (last 30 days), looked up by an admin on demand.
create table public.account_sales (
  handle text primary key,
  creator_id text,
  videos_counted integer not null default 0,
  revenue_usd numeric,
  ad_revenue_usd numeric,
  views bigint,
  ad_videos integer not null default 0,
  top_videos jsonb not null default '[]'::jsonb,
  note text,
  fetched_at timestamptz not null default now()
);
alter table public.account_sales enable row level security;
create policy "admin manages account sales"
  on public.account_sales for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
