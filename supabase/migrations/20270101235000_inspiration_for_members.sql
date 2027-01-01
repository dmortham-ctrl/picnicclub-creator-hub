-- "Inspirasi" is now a tab of Riset Produk: whoever has Riset access may read its two tables. Writing stays with the
-- daily job's own functions.
drop policy "admin reads top lists" on public.tiktok_top_list;
create policy "riset access reads top lists" on public.tiktok_top_list for select to authenticated using ((select public.has_research_access()));
drop policy "admin reads top videos" on public.tiktok_top_video;
create policy "riset access reads top videos" on public.tiktok_top_video for select to authenticated using ((select public.has_research_access()));
