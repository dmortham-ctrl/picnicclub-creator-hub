-- TikTok's own bestseller rankings (7 and 30 days) per category, refreshed daily by the same job as the API products.

create table public.tiktok_bestseller_list (
  slot text not null check (slot in ('7D', '30D')),
  category text not null,
  until date not null,
  saved_on date not null,
  primary key (slot, category)
);

create table public.tiktok_bestseller (
  slot text not null,
  category text not null,
  rank integer not null,
  product_id text not null,
  title text not null,
  shop text not null default '',
  image text not null default '',
  rating numeric,
  gmv_min numeric,
  gmv_max numeric,
  -- From the affiliate API; "open" is false when the product is not in an open collaboration.
  open boolean not null default false,
  price numeric,
  commission numeric,
  earning numeric,
  total bigint,
  primary key (slot, category, rank),
  foreign key (slot, category) references public.tiktok_bestseller_list (slot, category) on delete cascade
);

alter table public.tiktok_bestseller_list enable row level security;
alter table public.tiktok_bestseller enable row level security;
create policy "admin reads bestseller lists" on public.tiktok_bestseller_list for select to authenticated using (public.is_admin());
create policy "admin reads bestsellers" on public.tiktok_bestseller for select to authenticated using (public.is_admin());

-- As before, plus the hour, the saved rankings and the connected shop.
create or replace function public.tiktok_api_claim(p_secret text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  local_now timestamp := now() at time zone 'Asia/Jakarta';
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.tiktok_api_lock set locked_until = now() + interval '90 seconds', last_run_at = now() where locked_until <= now();
  if not found then return null; end if;
  return jsonb_build_object(
    'day', local_now::date,
    'hour', extract(hour from local_now)::integer,
    'jobs', coalesce((select jsonb_agg(to_jsonb(j)) from public.tiktok_api_job j where j.day = local_now::date), '[]'::jsonb),
    'lists', coalesce((select jsonb_agg(to_jsonb(l)) from public.tiktok_bestseller_list l), '[]'::jsonb),
    'connection', (select jsonb_build_object('tokens', c.tokens, 'access_expires_at', c.access_expires_at) from public.tiktok_creator_connection c),
    'shop', (select jsonb_build_object('tokens', s.tokens, 'access_expires_at', s.access_expires_at, 'cipher', s.shop_cipher) from public.tiktok_shop_connection s)
  );
end;
$$;

create function public.tiktok_api_save_shop_tokens(p_secret text, p_tokens text, p_access_expires_at timestamptz, p_refresh_expires_at timestamptz) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.tiktok_shop_connection set tokens = p_tokens, access_expires_at = p_access_expires_at, refresh_expires_at = p_refresh_expires_at, updated_at = now() where id;
end;
$$;

-- Replaces one ranking. The running totals join the daily record, so units sold per period can be worked out later.
create function public.tiktok_api_save_bestsellers(p_secret text, p_day date, p_slot text, p_category text, p_until date, p_rows jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into public.tiktok_bestseller_list (slot, category, until, saved_on) values (p_slot, p_category, p_until, p_day)
  on conflict (slot, category) do update set until = excluded.until, saved_on = excluded.saved_on;
  delete from public.tiktok_bestseller where slot = p_slot and category = p_category;
  insert into public.tiktok_bestseller (slot, category, rank, product_id, title, shop, image, rating, gmv_min, gmv_max, open, price, commission, earning, total)
  select p_slot, p_category, x.rank, x.id, x.title, x.shop, x.image, x.rating, x.gmv_min, x.gmv_max, x.open, x.price, x.commission, x.earning, x.total
  from jsonb_to_recordset(p_rows) as x(rank integer, id text, title text, shop text, image text, rating numeric, gmv_min numeric, gmv_max numeric, open boolean, price numeric, commission numeric, earning numeric, total bigint)
  on conflict do nothing;
  insert into public.tiktok_api_sales (product_id, day, sold)
  select distinct on (x.id) x.id, p_day, x.total from jsonb_to_recordset(p_rows) as x(id text, total bigint) where x.total is not null
  on conflict do nothing;
end;
$$;

-- One ranking for the admin page. "sold" is the exact number of units added over the period, and stays null until
-- both ends of the period are on record.
create function public.tiktok_bestseller_report(p_slot text, p_category text) returns jsonb
language sql stable security invoker set search_path = public as $$
  with list as (
    select *, case slot when '7D' then 7 else 30 end as days from public.tiktok_bestseller_list where slot = p_slot and category = p_category
  ), items as (
    select b.rank, b.product_id as id, b.title, b.shop, b.image, b.rating, b.gmv_min, b.gmv_max, b.open, b.price, b.commission, b.earning, b.total,
      (select latest.sold - past.sold from public.tiktok_api_sales latest join public.tiktok_api_sales past on past.product_id = latest.product_id
        where latest.product_id = b.product_id and latest.day = list.saved_on and past.day = list.saved_on - list.days and latest.sold >= past.sold) as sold,
      (select jsonb_agg(jsonb_build_object('day', h.day, 'sold', h.sold) order by h.day) from public.tiktok_api_sales h
        where h.product_id = b.product_id and h.day between list.saved_on - list.days and list.saved_on) as history
    from list join public.tiktok_bestseller b on b.slot = list.slot and b.category = list.category
  )
  select jsonb_build_object(
    'until', (select until from list),
    'products', coalesce((select jsonb_agg(to_jsonb(items) order by items.rank) from items), '[]'::jsonb)
  );
$$;
revoke all on function public.tiktok_bestseller_report(text, text) from public, anon;
grant execute on function public.tiktok_bestseller_report(text, text) to authenticated;
