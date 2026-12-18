-- Riset Produk: "Semua Kategori" for TikTok Shop. Products of the categories the ranking pages do not offer, read
-- from the Partner Center's Product Marketplace and ordered by total sold. One delivery replaces the previous one;
-- members read, admins import.

create table public.research_market (
  id text primary key,                       -- TikTok's product id
  title text not null,
  category text not null,                    -- our own (Indonesian) category name
  image_url text,
  shop_name text,
  price_idr int,                             -- lowest price
  price_max_idr int,                         -- highest price (null when there is one price)
  sold_total int not null default 0,         -- sold since the product was listed, not a weekly figure
  rating numeric,
  commission_percent numeric,
  earn_idr int,                              -- commission per sale at the lowest price
  rank int not null,                         -- by total sold within its category
  collected_at timestamptz not null default now()
);

create index research_market_category_rank on public.research_market (category, rank);

alter table public.research_market enable row level security;

create policy "members read research market"
  on public.research_market for select to authenticated
  using (true);

create policy "admin manages research market"
  on public.research_market for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Replaces everything in one transaction, so a failed import never leaves half a list behind.
create or replace function public.research_replace_market(p_rows jsonb)
returns int
language plpgsql
security invoker
set search_path = public
as $$
declare
  saved int;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang boleh mengimpor produk.';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'Tidak ada produk untuk disimpan.';
  end if;

  delete from public.research_market where true;

  insert into public.research_market (id, title, category, image_url, shop_name, price_idr, price_max_idr, sold_total, rating, commission_percent, earn_idr, rank)
  select
    r->>'id',
    r->>'title',
    r->>'category',
    r->>'image_url',
    r->>'shop_name',
    (r->>'price_idr')::int,
    (r->>'price_max_idr')::int,
    coalesce((r->>'sold_total')::int, 0),
    (r->>'rating')::numeric,
    (r->>'commission_percent')::numeric,
    (r->>'earn_idr')::int,
    (r->>'rank')::int
  from jsonb_array_elements(p_rows) r;

  get diagnostics saved = row_count;
  return saved;
end;
$$;

revoke all on function public.research_replace_market(jsonb) from public, anon;
grant execute on function public.research_replace_market(jsonb) to authenticated;
