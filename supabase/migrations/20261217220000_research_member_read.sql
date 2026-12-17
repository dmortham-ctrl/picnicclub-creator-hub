-- Riset Produk opened to every signed-in account (17 December 2026), at the admin's request.
-- Members only read the rankings from the MCN dashboards and keep their own watchlist; every write to the
-- catalogue, the content tools and the import log stay with admins (the existing "admin manages ..." policies).

create policy "members read research products"
  on public.research_products for select to authenticated
  using (source in ('tiktok-partner-center', 'shopee-mcn'));

create policy "members read research snapshots"
  on public.research_snapshots for select to authenticated
  using (exists (select 1 from public.research_products p where p.id = product_id));

drop policy "admin manages own research watchlist" on public.research_watchlist;
create policy "own research watchlist"
  on public.research_watchlist for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());
