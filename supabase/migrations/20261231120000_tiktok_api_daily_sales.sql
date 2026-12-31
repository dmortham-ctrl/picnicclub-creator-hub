-- Daily record of the products found with the Affiliate Creator API, so 7 and 30 day sales can be worked out from
-- TikTok's running "units sold" figure. The daily job writes through SECURITY DEFINER functions guarded by CRON_SECRET
-- (the same check as the research job); admins read.

create table public.tiktok_api_product (
  product_id text primary key,
  category text not null,
  title text not null,
  shop text not null default '',
  price numeric,
  commission numeric,
  earning numeric,
  link text not null default '',
  image text not null default '',
  sold bigint,
  updated_on date not null
);
create index tiktok_api_product_category on public.tiktok_api_product (category, updated_on);

create table public.tiktok_api_sales (
  product_id text not null,
  day date not null,
  sold bigint not null,
  primary key (product_id, day)
);
create index tiktok_api_sales_day on public.tiktok_api_sales (day);

create table public.tiktok_api_job (
  day date not null,
  category text not null,
  next_page text not null default '',
  pages integer not null default 0,
  fetched integer not null default 0,
  errors integer not null default 0,
  done boolean not null default false,
  primary key (day, category)
);

create table public.tiktok_api_lock (
  id boolean primary key default true check (id),
  locked_until timestamptz not null default now(),
  last_run_at timestamptz,
  last_note text
);
insert into public.tiktok_api_lock default values;

alter table public.tiktok_api_product enable row level security;
alter table public.tiktok_api_sales enable row level security;
alter table public.tiktok_api_job enable row level security;
alter table public.tiktok_api_lock enable row level security;
create policy "admin reads api products" on public.tiktok_api_product for select to authenticated using (public.is_admin());
create policy "admin reads api sales" on public.tiktok_api_sales for select to authenticated using (public.is_admin());
create policy "admin reads api job" on public.tiktok_api_job for select to authenticated using (public.is_admin());
create policy "admin reads api lock" on public.tiktok_api_lock for select to authenticated using (public.is_admin());

-- Takes the job for a short while and returns what it needs. Null while another run holds it.
create function public.tiktok_api_claim(p_secret text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.tiktok_api_lock set locked_until = now() + interval '90 seconds', last_run_at = now() where locked_until <= now();
  if not found then return null; end if;
  return jsonb_build_object(
    'day', today,
    'jobs', coalesce((select jsonb_agg(to_jsonb(j)) from public.tiktok_api_job j where j.day = today), '[]'::jsonb),
    'connection', (select jsonb_build_object('tokens', c.tokens, 'access_expires_at', c.access_expires_at) from public.tiktok_creator_connection c)
  );
end;
$$;

create function public.tiktok_api_save_page(p_secret text, p_day date, p_category text, p_products jsonb, p_next text, p_fetched integer, p_done boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;

  insert into public.tiktok_api_product as p (product_id, category, title, shop, price, commission, earning, link, image, sold, updated_on)
  select x.id, p_category, x.title, x.shop, x.price, x.commission, x.earning, x.link, x.image, x.sold, p_day
  from jsonb_to_recordset(p_products) as x(id text, title text, shop text, price numeric, commission numeric, earning numeric, link text, image text, sold bigint)
  on conflict (product_id) do update set
    category = excluded.category, title = excluded.title, shop = excluded.shop, price = excluded.price, commission = excluded.commission,
    earning = excluded.earning, link = excluded.link, image = excluded.image, sold = excluded.sold, updated_on = excluded.updated_on;

  insert into public.tiktok_api_sales (product_id, day, sold)
  select x.id, p_day, x.sold from jsonb_to_recordset(p_products) as x(id text, sold bigint) where x.sold is not null
  on conflict (product_id, day) do update set sold = excluded.sold;

  insert into public.tiktok_api_job as j (day, category, next_page, pages, fetched, done)
  values (p_day, p_category, p_next, 1, p_fetched, p_done)
  on conflict (day, category) do update set next_page = excluded.next_page, pages = j.pages + 1, fetched = excluded.fetched, done = excluded.done;

  -- 30 days need the figure from 30 days back; older rows are of no use.
  if p_done then
    delete from public.tiktok_api_sales where day < p_day - 40;
    delete from public.tiktok_api_job where day < p_day - 40;
    delete from public.tiktok_api_product where updated_on < p_day - 40;
  end if;
end;
$$;

-- Ends a run, keeping the job closed for a minute so that calls cannot hurry TikTok. p_failed marks a category that errored.
create function public.tiktok_api_release(p_secret text, p_note text, p_day date, p_failed text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_failed is not null then
    insert into public.tiktok_api_job as j (day, category, errors) values (p_day, p_failed, 1)
    on conflict (day, category) do update set errors = j.errors + 1;
  end if;
  update public.tiktok_api_lock set locked_until = now() + interval '60 seconds', last_note = left(p_note, 500) where id;
end;
$$;

create function public.tiktok_api_save_tokens(p_secret text, p_tokens text, p_access_expires_at timestamptz, p_refresh_expires_at timestamptz) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.tiktok_creator_connection set tokens = p_tokens, access_expires_at = p_access_expires_at, refresh_expires_at = p_refresh_expires_at, updated_at = now() where id;
end;
$$;

-- One category for the admin page. p_days 0 = TikTok's running total; 7 or 30 = what was added in that many days,
-- only for products recorded on both ends. Never an estimate. "history" is the running total per recorded day.
create function public.tiktok_api_report(p_category text, p_days integer) returns jsonb
language sql stable security invoker set search_path = public as $$
  with span as (
    select min(day) as first_day, max(day) as last_day from public.tiktok_api_job where category = p_category and done
  ), items as (
    select p.product_id as id, p.title, p.shop, p.price, p.commission, p.earning, p.link, p.image, latest.sold as total,
      case when p_days = 0 then latest.sold else latest.sold - past.sold end as sold
    from span
    join public.tiktok_api_sales latest on latest.day = span.last_day
    join public.tiktok_api_product p on p.product_id = latest.product_id and p.category = p_category
    left join public.tiktok_api_sales past on past.product_id = p.product_id and past.day = span.last_day - p_days
    where p_days = 0 or latest.sold >= past.sold
    order by sold desc, p.product_id
    limit 100
  ), full_items as (
    select items.*, (
      select jsonb_agg(jsonb_build_object('day', h.day, 'sold', h.sold) order by h.day)
      from public.tiktok_api_sales h, span
      where h.product_id = items.id and h.day between span.last_day - (case when p_days = 0 then 30 else p_days end) and span.last_day
    ) as history
    from items
  )
  select jsonb_build_object(
    'day', (select last_day from span),
    'availableFrom', (select first_day + p_days from span),
    'products', coalesce((select jsonb_agg(to_jsonb(f) order by f.sold desc, f.id) from full_items f), '[]'::jsonb)
  );
$$;

revoke all on function public.tiktok_api_report(text, integer) from public, anon;
grant execute on function public.tiktok_api_report(text, integer) to authenticated;
