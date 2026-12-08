-- Public figures of any TikTok / Instagram account an admin looks up (the person need not be registered).
create table public.account_checks (
  platform text not null check (platform in ('tiktok', 'instagram')),
  handle text not null,
  followers bigint,
  median_views bigint,
  engagement_percent numeric,
  posts_counted integer not null default 0,
  note text,
  fetched_at timestamptz not null default now(),
  primary key (platform, handle)
);
alter table public.account_checks enable row level security;
create policy "admin manages account checks"
  on public.account_checks for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
