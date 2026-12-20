-- Creators whose TikTok account could not be matched in the MCN dashboard stay on the /creators catalog
-- but are kept off the home page's Top 100.
alter table public.profile_stats add column home_hidden boolean not null default false;
