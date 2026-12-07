-- Riset Produk: buyer reviews of a TikTok Shop product, fetched on demand and kept so they are paid for once.
-- Reviewer names, photos and contacts are never stored.
create table public.research_reviews (
  product_id uuid primary key references public.research_products(id) on delete cascade,
  reviews jsonb not null,
  summary jsonb,
  stats jsonb,
  fetched_at timestamptz not null default now()
);
alter table public.research_reviews enable row level security;
create policy "admin manages research reviews"
  on public.research_reviews for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
