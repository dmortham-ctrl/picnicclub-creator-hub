-- Public figures of the TikTok / Instagram accounts creators link on their profile, for the admin only.
create table public.creator_stats (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  platform text not null check (platform in ('tiktok', 'instagram')),
  handle text not null,
  followers bigint,
  median_views bigint,
  engagement_percent numeric,
  posts_counted integer not null default 0,
  note text,
  fetched_at timestamptz not null default now(),
  primary key (profile_id, platform)
);
alter table public.creator_stats enable row level security;
create policy "admin manages creator stats"
  on public.creator_stats for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
