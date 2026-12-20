-- Position of the creator among all Picnic Club creators (1 = best), worked out from the TikTok Shop report. Only the
-- position is stored here: the sales figures behind it are confidential and stay out of this publicly readable table.
alter table public.profile_stats add column ranking integer;
