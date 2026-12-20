-- Numbers shown on a creator's catalog card and detail page (followers, sales, views...). They come from the TikTok
-- Shop Partner Center "Custom report" for one period, so they are written by an admin and read by everyone.
-- (The older creator_stats table belongs to the account-checker tool and is a different thing.)

create table public.profile_stats (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  followers integer not null default 0,
  gmv bigint not null default 0,
  orders integer not null default 0,
  items_sold integer not null default 0,
  views bigint not null default 0,
  videos integer not null default 0,
  live_streams integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.profile_stats enable row level security;

create policy "anyone reads profile stats" on public.profile_stats for select to anon, authenticated using (true);
create policy "admin writes profile stats" on public.profile_stats for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on public.profile_stats to anon, authenticated;
