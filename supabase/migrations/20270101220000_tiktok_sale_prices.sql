-- TikTok's affiliate API often leaves the sale price empty and gives only the price before discount. Its commission
-- amount is for the sale price, so amount / rate is what the product really sells for. The ranking's product details
-- have no commission amount at all: an amount worked out from the price before discount was too high.
update public.tiktok_api_product set price = round(earning * 100 / commission) where earning > 0 and commission > 0;
update public.tiktok_bestseller set earning = null where earning is not null;

-- As before, but with the sale price and commission amount from the daily product record where it has the product.
-- Without a commission amount ("earning") the price is the one before discount.
create or replace function public.tiktok_bestseller_report(p_slot text, p_category text) returns jsonb
language sql stable security invoker set search_path = public as $$
  with list as (
    select *, case slot when '7D' then 7 else 30 end as days from public.tiktok_bestseller_list where slot = p_slot and category = p_category
  ), items as (
    select b.rank, b.product_id as id, b.title, b.shop, b.image, b.rating, b.gmv_min, b.gmv_max, b.open,
      coalesce(sale.price, b.price) as price,
      coalesce(sale.commission, b.commission) as commission, sale.earning, b.total,
      (select latest.sold - past.sold from public.tiktok_api_sales latest join public.tiktok_api_sales past on past.product_id = latest.product_id
        where latest.product_id = b.product_id and latest.day = list.saved_on and past.day = list.saved_on - list.days and latest.sold >= past.sold) as sold,
      (select jsonb_agg(jsonb_build_object('day', h.day, 'sold', h.sold) order by h.day) from public.tiktok_api_sales h
        where h.product_id = b.product_id and h.day between list.saved_on - list.days and list.saved_on) as history
    from list join public.tiktok_bestseller b on b.slot = list.slot and b.category = list.category
    left join lateral (
      select p.price, p.commission, p.earning from public.tiktok_api_product p
      where p.product_id = b.product_id and p.earning > 0 and p.updated_on >= list.saved_on - 1
      order by p.updated_on desc limit 1
    ) sale on b.open
  )
  select jsonb_build_object(
    'until', (select until from list),
    'products', coalesce((select jsonb_agg(to_jsonb(items) order by items.rank) from items), '[]'::jsonb)
  );
$$;
