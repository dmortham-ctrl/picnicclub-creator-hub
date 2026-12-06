-- Riset Produk: daily automated scrape.
-- The Vercel cron/webhook has no signed-in admin and must NOT hold the service_role key, so it talks to
-- the database only through the SECURITY DEFINER functions below. Each one demands a shared secret whose
-- sha256 hash lives in a table nobody (anon/authenticated) can read. The hash is set out-of-band with
-- `npm run db:sql`, never in a migration.

create table if not exists public.research_ingest_secret (
  id boolean primary key default true check (id),
  secret_sha256 text not null
);
alter table public.research_ingest_secret enable row level security; -- no policies: only definer functions read it
revoke all on public.research_ingest_secret from anon, authenticated;

create or replace function public.research_secret_ok(p_secret text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select coalesce(
    (select s.secret_sha256 = encode(extensions.digest(coalesce(p_secret, ''), 'sha256'), 'hex')
       from public.research_ingest_secret s limit 1),
    false);
$$;
revoke all on function public.research_secret_ok(text) from public, anon, authenticated;

-- What the daily job needs: the admins' saved niches (keywords to scrape) and the campaigns (for seasonal tags).
create or replace function public.research_job_info(p_secret text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object(
    'keywords', coalesce((select jsonb_agg(t order by t) from (select distinct term as t from public.research_niches) x), '[]'::jsonb),
    'campaigns', coalesce((select jsonb_agg(jsonb_build_object('key', key, 'name', name, 'starts_on', starts_on, 'peak_on', peak_on, 'ends_on', ends_on, 'keywords', to_jsonb(keywords)) order by sort_order) from public.research_campaigns), '[]'::jsonb)
  );
end;
$$;

-- What we already know about these products, so the webhook can turn two lifetime totals into a monthly rate.
create or replace function public.research_prior(p_secret text, p_platform text, p_ids text[])
returns table (external_id text, sold_period integer, sold_month_est integer, last_scraped_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
    select p.external_id, p.sold_period, p.sold_month_est, p.last_scraped_at
    from public.research_products p
    where p.platform = p_platform and p.external_id = any (p_ids);
end;
$$;

-- Upsert scraped rows (same shape as research_products), refresh "Pesaing Sepi", log the run.
create or replace function public.research_ingest(p_secret text, p_rows jsonb, p_source text, p_platform text, p_note text)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  saved integer;
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'rows must be a json array'; end if;

  with incoming as (
    select * from jsonb_populate_recordset(null::public.research_products, p_rows)
  ), up as (
    insert into public.research_products (
      platform, external_id, title, category, image_url, product_url, shop_id, shop_name, location,
      price_idr, original_price_idr, rating, review_count, period, sold_period, sold_month_est,
      revenue_month_est_idr, growth_percent, commission_percent, launch_date, breakout_score, is_breakout,
      is_sweet_spot, seasonal_tag, is_risky, risk_reason, source, raw, last_scraped_at)
    select
      platform, external_id, title, category, image_url, product_url, shop_id, shop_name, location,
      price_idr, original_price_idr, rating, review_count, period, sold_period, sold_month_est,
      revenue_month_est_idr, growth_percent, commission_percent, launch_date, coalesce(breakout_score, 0),
      coalesce(is_breakout, false), coalesce(is_sweet_spot, false), seasonal_tag, coalesce(is_risky, false),
      risk_reason, source, raw, coalesce(last_scraped_at, now())
    from incoming
    where platform in ('shopee', 'tiktok') and external_id is not null and title is not null
    on conflict (platform, external_id) do update set
      title = excluded.title,
      category = coalesce(excluded.category, research_products.category),
      image_url = coalesce(excluded.image_url, research_products.image_url),
      product_url = coalesce(excluded.product_url, research_products.product_url),
      shop_id = coalesce(excluded.shop_id, research_products.shop_id),
      shop_name = coalesce(excluded.shop_name, research_products.shop_name),
      location = coalesce(excluded.location, research_products.location),
      price_idr = excluded.price_idr,
      original_price_idr = excluded.original_price_idr,
      rating = coalesce(excluded.rating, research_products.rating),
      review_count = coalesce(excluded.review_count, research_products.review_count),
      period = excluded.period,
      sold_period = excluded.sold_period,
      sold_month_est = excluded.sold_month_est,
      revenue_month_est_idr = excluded.revenue_month_est_idr,
      growth_percent = excluded.growth_percent,
      commission_percent = coalesce(excluded.commission_percent, research_products.commission_percent),
      launch_date = coalesce(excluded.launch_date, research_products.launch_date),
      breakout_score = excluded.breakout_score,
      is_breakout = excluded.is_breakout,
      is_sweet_spot = excluded.is_sweet_spot,
      seasonal_tag = excluded.seasonal_tag,
      is_risky = excluded.is_risky,
      risk_reason = excluded.risk_reason,
      source = excluded.source,
      raw = excluded.raw,
      last_scraped_at = excluded.last_scraped_at
    returning 1
  )
  select count(*) into saved from up;

  perform public.research_refresh_competition();
  insert into public.research_imports (source, platform, period, rows_in, rows_saved, note)
  values (p_source, p_platform, 'harian', jsonb_array_length(p_rows), saved, p_note);
  return saved;
end;
$$;

-- Log a run that produced nothing (failure, budget exhausted, ...).
create or replace function public.research_log(p_secret text, p_source text, p_platform text, p_note text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into public.research_imports (source, platform, period, rows_in, rows_saved, note)
  values (p_source, p_platform, 'harian', 0, 0, left(p_note, 300));
end;
$$;

revoke all on function public.research_job_info(text), public.research_prior(text, text, text[]),
  public.research_ingest(text, jsonb, text, text, text), public.research_log(text, text, text, text) from public;
grant execute on function public.research_job_info(text), public.research_prior(text, text, text[]),
  public.research_ingest(text, jsonb, text, text, text), public.research_log(text, text, text, text) to anon, authenticated;
