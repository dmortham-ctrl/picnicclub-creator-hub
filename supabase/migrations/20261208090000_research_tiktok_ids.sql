-- Riset Produk: TikTok data now comes from devcake/tiktok-shop-data-scraper, keyed by the TikTok product id.

-- Rows from the old scraper were keyed by Tokopedia's id; their links end in the TikTok id. Use that id, so the same
-- product is updated instead of added twice. The old id stays in raw->>'product_id'.
with mapped as (
  select id, substring(product_url from '[^0-9](1[0-9]{18})/?(?:\?.*)?$') as tiktok_id
  from public.research_products
  where platform = 'tiktok' and source = 'herus13/tiktok-shop-scraper'
)
update public.research_products p
set external_id = m.tiktok_id
from mapped m
where p.id = m.id and m.tiktok_id is not null
  and not exists (select 1 from public.research_products o where o.platform = 'tiktok' and o.external_id = m.tiktok_id);

-- The webhook also needs to know which scraper produced the previous total: totals of two scrapers are not comparable.
drop function if exists public.research_prior(text, text, text[]);
create function public.research_prior(p_secret text, p_platform text, p_ids text[])
returns table (external_id text, sold_period integer, sold_month_est integer, last_scraped_at timestamptz, source text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
    select p.external_id, p.sold_period, p.sold_month_est, p.last_scraped_at, p.source
    from public.research_products p
    where p.platform = p_platform and p.external_id = any (p_ids);
end;
$$;
revoke all on function public.research_prior(text, text, text[]) from public;
grant execute on function public.research_prior(text, text, text[]) to anon, authenticated;
