-- Riset Produk: the catalogue grew past 20.000 products (every platform and sub-category of the MCN rankings), too
-- much to send to each browser. The database now filters, orders and pages it. Both functions run with the caller's
-- rights, so the row level security of research_products and research_watchlist still applies.

create index if not exists research_products_snapshot_time on public.research_products (source, last_scraped_at desc);

-- A ranking figure as the dashboards write it, as a number: Shopee "8,9RB" / "1,2JT", TikTok "102.3K" / "92.5%".
create or replace function public.research_figure(p_platform text, p_value text) returns numeric
language sql immutable set search_path = public as $$
  select case
    when p_platform = 'shopee' and p_value ~ '^[0-9.]+(,[0-9]+)?(RB|JT)?\+?$' then
      replace(replace(regexp_replace(p_value, '(RB|JT|\+)', '', 'g'), '.', ''), ',', '.')::numeric
      * case when p_value like '%JT%' then 1000000 when p_value like '%RB%' then 1000 else 1 end
    when p_platform = 'tiktok' and p_value ~ '^[0-9,]+(\.[0-9]+)?(K|M|%)?\+?$' then
      regexp_replace(p_value, '[KM%+,]', '', 'g')::numeric
      * case when p_value like '%M%' then 1000000 when p_value like '%K%' then 1000 else 1 end
    else 0
  end
$$;

-- One page of a ranking. p_category null = every category's ranking pooled (ordered by the figure), which the price
-- ranges need; p_saved = the caller's watchlist instead of the ranking.
create or replace function public.research_feed(
  p_platform text,
  p_list text,
  p_category text default null,
  p_above numeric default null,
  p_upto numeric default null,
  p_search text default null,
  p_sort text default 'rank',
  p_saved boolean default false,
  p_limit int default 24,
  p_offset int default 0
) returns jsonb
language sql stable security invoker set search_path = public as $$
  with snapshot as (
    select p_source as source, (select max(last_scraped_at) from research_products r where r.source = p_source) as at
    from (select case p_platform when 'shopee' then 'shopee-mcn' else 'tiktok-partner-center' end as p_source) s
  ),
  matching as (
    select p.*,
      -- A saved product that has left the rankings keeps no old standing.
      case when p.last_scraped_at = s.at then p.raw -> 'lists' end as lists
    from research_products p
    join snapshot s on p.source = s.source
    where (
        case when p_saved then exists (select 1 from research_watchlist w where w.product_id = p.id and w.owner_id = auth.uid())
        else p.last_scraped_at = s.at
          and case when p_category is null then p.raw -> 'lists' -> p_list is not null
                   else p.raw -> 'lists' -> p_list -> 'ranks' ->> p_category is not null end
        end
      )
      and (p_above is null or p.price_idr > p_above)
      and (p_upto is null or p.price_idr <= p_upto)
      and (coalesce(p_search, '') = ''
        or strpos(lower(p.title || ' ' || coalesce(p.shop_name, '')), lower(p_search)) > 0)
  ),
  ordered as (
    select m.*,
      row_number() over (order by
        case when p_sort = 'commission' then m.commission_percent end desc nulls last,
        case when p_sort = 'sold' then coalesce(m.sold_month_est, m.sold_period) end desc nulls last,
        case when p_sort = 'price' then m.price_idr end asc nulls last,
        case when p_sort = 'rank' and p_category is not null then (m.lists -> p_list -> 'ranks' ->> p_category)::int end asc nulls last,
        case when p_sort = 'rank' and p_category is null then research_figure(p_platform, m.lists -> p_list ->> 'value') end desc nulls last,
        m.id
      ) as position,
      count(*) over () as total
    from matching m
  ),
  page as (
    select * from ordered
    where position > p_offset and position <= p_offset + least(greatest(p_limit, 1), 5000)
  )
  select jsonb_build_object(
    'total', coalesce((select total from ordered limit 1), 0),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'platform', platform, 'title', title, 'category', category, 'image_url', image_url,
        'product_url', product_url, 'shop_name', shop_name, 'price_idr', price_idr, 'sold_period', sold_period,
        'sold_month_est', sold_month_est, 'revenue_month_est_idr', revenue_month_est_idr,
        'commission_percent', commission_percent, 'seasonal_tag', seasonal_tag, 'source', source,
        'last_scraped_at', last_scraped_at, 'lists', lists) order by position)
      from page), '[]'::jsonb)
  )
$$;

-- The dashboard's figures: products per marketplace and per tab, per season, and when the data came in.
create or replace function public.research_summary() returns jsonb
language sql stable security invoker set search_path = public as $$
  with current_rows as (
    select p.platform, p.seasonal_tag, p.raw -> 'lists' as lists, p.last_scraped_at
    from research_products p
    join (
      select s.source, (select max(last_scraped_at) from research_products r where r.source = s.source) as at
      from (values ('tiktok-partner-center'), ('shopee-mcn')) s(source)
    ) latest on latest.source = p.source and latest.at = p.last_scraped_at
  )
  select jsonb_build_object(
    'updated', (select max(last_scraped_at) from current_rows),
    'total', coalesce((select jsonb_object_agg(platform, n) from (select platform, count(*) as n from current_rows group by platform) t), '{}'::jsonb),
    'lists', coalesce((
      select jsonb_object_agg(list, n)
      from (select key as list, count(*) as n from current_rows c, jsonb_object_keys(c.lists) as key group by key) l), '{}'::jsonb),
    'seasons', coalesce((select jsonb_object_agg(seasonal_tag, n) from (select seasonal_tag, count(*) as n from current_rows where seasonal_tag is not null group by seasonal_tag) s), '{}'::jsonb)
  )
$$;

revoke all on function public.research_feed(text, text, text, numeric, numeric, text, text, boolean, int, int), public.research_summary(), public.research_figure(text, text) from public, anon;
grant execute on function public.research_feed(text, text, text, numeric, numeric, text, text, boolean, int, int), public.research_summary(), public.research_figure(text, text) to authenticated;
