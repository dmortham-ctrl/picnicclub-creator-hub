-- Riset Produk (admin only for now): product catalogue imported from Apify scrapers,
-- a daily-ish history of each product, seasonal campaigns, and a private watchlist.
-- Every table is locked to admins through RLS (public.is_admin()).

create table public.research_products (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('shopee', 'tiktok')),
  external_id text not null,
  title text not null,
  category text,
  image_url text,
  product_url text,
  shop_id text,
  shop_name text,
  location text,
  price_idr numeric,
  original_price_idr numeric,
  rating numeric,
  review_count integer,
  period text,                      -- window of the sales numbers: last30Day, last7Day, lastDay, YYYY-MM
  sold_period integer,              -- units sold inside that window (null when the source has no sales data)
  sold_month_est integer,           -- estimate, normalised to 30 days
  revenue_month_est_idr numeric,    -- estimate, normalised to 30 days
  growth_percent numeric,           -- revenue change against the previous period
  commission_percent numeric,
  launch_date date,
  breakout_score integer not null default 0,
  is_breakout boolean not null default false,       -- "Baru Meledak"
  is_sweet_spot boolean not null default false,     -- "Siap Affiliate"
  competitor_shops integer,
  is_low_competition boolean not null default false, -- "Pesaing Sepi"
  seasonal_tag text,                                -- key of research_campaigns
  is_risky boolean not null default false,          -- "Waspada"
  risk_reason text,
  source text not null,             -- Apify actor the row came from
  raw jsonb,
  first_seen_at timestamptz not null default now(),
  last_scraped_at timestamptz not null default now(),
  unique (platform, external_id)
);
create index research_products_platform on public.research_products (platform);
create index research_products_revenue on public.research_products (revenue_month_est_idr desc nulls last);
alter table public.research_products enable row level security;
create policy "admin manages research products"
  on public.research_products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- One row per import per product, so trends can be charted later.
create table public.research_snapshots (
  id bigint generated always as identity primary key,
  product_id uuid not null references public.research_products(id) on delete cascade,
  scraped_at timestamptz not null default now(),
  price_idr numeric,
  sold_period integer,
  revenue_month_est_idr numeric,
  growth_percent numeric,
  rating numeric
);
create index research_snapshots_product_time on public.research_snapshots (product_id, scraped_at desc);
alter table public.research_snapshots enable row level security;
create policy "admin manages research snapshots"
  on public.research_snapshots for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.research_snapshot_product() returns trigger
language plpgsql as $$
begin
  insert into public.research_snapshots (product_id, scraped_at, price_idr, sold_period, revenue_month_est_idr, growth_percent, rating)
  values (new.id, new.last_scraped_at, new.price_idr, new.sold_period, new.revenue_month_est_idr, new.growth_percent, new.rating);
  return new;
end;
$$;
create trigger research_products_snapshot
  after insert or update of last_scraped_at on public.research_products
  for each row execute function public.research_snapshot_product();

create table public.research_campaigns (
  key text primary key,
  name text not null,
  starts_on date not null,
  peak_on date not null,
  ends_on date not null,
  keywords text[] not null default '{}',
  sort_order integer not null default 0
);
alter table public.research_campaigns enable row level security;
create policy "admin manages research campaigns"
  on public.research_campaigns for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

insert into public.research_campaigns (key, name, starts_on, peak_on, ends_on, keywords, sort_order) values
  ('mega_sale', 'Mega Sale 9.9 - 12.12', '2026-08-20', '2026-12-12', '2026-12-12', '{}', 1),
  ('natal_tahun_baru', 'Natal & Tahun Baru', '2026-11-01', '2026-12-25', '2026-12-31',
    '{natal,christmas,pohon natal,hampers,parcel,kado,gift,kalender,tahun baru,terompet}', 2),
  ('musim_hujan', 'Musim Hujan', '2026-10-01', '2027-01-15', '2027-02-28',
    '{jas hujan,mantel hujan,payung,raincoat,sepatu boot,waterproof,anti air,jaket,hoodie,sweater,selimut,vitamin,jahe,madu,pelindung tas}', 3),
  ('ramadan_lebaran', 'Ramadan & Lebaran', '2027-01-10', '2027-03-10', '2027-03-25',
    '{mukena,sarung,koko,gamis,kurma,sirup,hampers lebaran,kue kering,toples,sajadah,peci,baju muslim,tasbih,abaya}', 4),
  ('back_to_school', 'Back to School', '2027-06-15', '2027-07-15', '2027-08-05',
    '{tas sekolah,seragam,alat tulis,buku tulis,tempat pensil,kotak makan anak,botol minum anak}', 5);

-- Watchlist is private to the signed-in admin.
create table public.research_watchlist (
  owner_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.research_products(id) on delete cascade,
  notes text not null default '',
  created_at timestamptz not null default now(),
  primary key (owner_id, product_id)
);
alter table public.research_watchlist enable row level security;
create policy "admin manages own research watchlist"
  on public.research_watchlist for all to authenticated
  using (public.is_admin() and owner_id = auth.uid())
  with check (public.is_admin() and owner_id = auth.uid());

-- Log of imports (what, when, how many rows).
create table public.research_imports (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references auth.users(id) on delete set null,
  source text not null,
  platform text not null,
  period text,
  rows_in integer not null default 0,
  rows_saved integer not null default 0,
  note text,
  created_at timestamptz not null default now()
);
alter table public.research_imports enable row level security;
create policy "admin manages research imports"
  on public.research_imports for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- "Pesaing Sepi" estimate: how many distinct sellers in OUR catalogue sell something
-- that starts with the same three words. Deliberately rough; a product is "sepi" when
-- three or fewer sellers share its key. Runs under the caller's RLS, so only admins change rows.
create or replace function public.research_refresh_competition() returns void
language sql security invoker as $$
  with keyed as (
    select id, platform, coalesce(shop_id, id::text) as seller,
      array_to_string((regexp_split_to_array(btrim(regexp_replace(lower(title), '[^a-z0-9 ]', ' ', 'g')), '\s+'))[1:3], ' ') as k
    from public.research_products
  ), counts as (
    select platform, k, count(distinct seller)::int as n from keyed group by platform, k
  )
  update public.research_products p
  set competitor_shops = c.n, is_low_competition = c.n <= 3
  from keyed kd join counts c on c.platform = kd.platform and c.k = kd.k
  where p.id = kd.id;
$$;
grant execute on function public.research_refresh_competition() to authenticated;
