-- Sales figures (GMV, orders, items sold) are confidential, and this table is readable by everyone, so they do not
-- belong in it. Only the numbers that are public on a TikTok profile stay.
alter table public.profile_stats drop column gmv, drop column orders, drop column items_sold;
