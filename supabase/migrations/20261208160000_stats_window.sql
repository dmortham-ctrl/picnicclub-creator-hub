-- Figures now cover the last 30 days. Rows without window_days were measured from the 12 latest posts and are due again.
alter table public.creator_stats add column window_days integer;
alter table public.account_checks add column window_days integer;
