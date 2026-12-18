-- The access check in the member read policies ran once per row, which made the catalogue summary take more than six
-- seconds for a member. Wrapped in a sub-select it runs once per query.
drop policy "members read research products" on public.research_products;
create policy "members read research products"
  on public.research_products for select to authenticated
  using ((select public.has_research_access()) and source in ('tiktok-partner-center', 'shopee-mcn'));

drop policy "members read research snapshots" on public.research_snapshots;
create policy "members read research snapshots"
  on public.research_snapshots for select to authenticated
  using ((select public.has_research_access()) and exists (select 1 from public.research_products p where p.id = product_id));

drop policy "members read research keywords" on public.research_keywords;
create policy "members read research keywords"
  on public.research_keywords for select to authenticated
  using ((select public.has_research_access()));

drop policy "members read research market" on public.research_market;
create policy "members read research market"
  on public.research_market for select to authenticated
  using ((select public.has_research_access()));
