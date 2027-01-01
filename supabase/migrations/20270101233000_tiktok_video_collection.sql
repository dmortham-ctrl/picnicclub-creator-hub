-- Every video that has been in a best selling list, so that categories fill up over time. TikTok's figures are for the
-- list's own period, so a video keeps the record with its highest sales, together with that period.
create table public.tiktok_top_video (
  video_id text primary key,
  item jsonb not null,
  gmv numeric not null default 0,
  slot text not null,
  until date not null,
  first_on date not null,
  last_on date not null
);
create index tiktok_top_video_gmv on public.tiktok_top_video (gmv desc, video_id);
alter table public.tiktok_top_video enable row level security;
create policy "admin reads top videos" on public.tiktok_top_video for select to authenticated using (public.is_admin());

-- Only called by the function below and once here, to start with the lists already saved.
create function public.tiktok_collect_videos(p_day date, p_slot text, p_until date, p_items jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.tiktok_top_video as v (video_id, item, gmv, slot, until, first_on, last_on)
  select distinct on (i ->> 'id') i ->> 'id', i - 'rank', coalesce((i ->> 'gmv_max')::numeric, 0), p_slot, p_until, p_day, p_day
  from jsonb_array_elements(p_items) i where i ->> 'id' is not null
  on conflict (video_id) do update set
    item = case when excluded.gmv >= v.gmv then excluded.item else v.item end,
    slot = case when excluded.gmv >= v.gmv then excluded.slot else v.slot end,
    until = case when excluded.gmv >= v.gmv then excluded.until else v.until end,
    gmv = greatest(excluded.gmv, v.gmv),
    last_on = excluded.last_on;
  -- Half a year without selling among the best is no longer an example to follow.
  delete from public.tiktok_top_video where last_on < p_day - 180;
$$;
revoke all on function public.tiktok_collect_videos(date, text, date, jsonb) from public, anon, authenticated;

select public.tiktok_collect_videos(saved_on, slot, until, items) from public.tiktok_top_list where kind = 'videos';

create or replace function public.tiktok_api_save_top(p_secret text, p_day date, p_kind text, p_slot text, p_until date, p_items jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into public.tiktok_top_list (kind, slot, until, saved_on, items) values (p_kind, p_slot, p_until, p_day, p_items)
  on conflict (kind, slot) do update set until = excluded.until, saved_on = excluded.saved_on, items = excluded.items;
  if p_kind = 'videos' then perform public.tiktok_collect_videos(p_day, p_slot, p_until, p_items); end if;
end;
$$;

-- One page (12 videos) of the collection, highest sales first, with the number of videos per category.
create function public.tiktok_video_collection(p_category text, p_page integer) returns jsonb
language sql stable security invoker set search_path = public as $$
  with hits as (
    select * from public.tiktok_top_video
    where p_category = '' or item -> 'products' @> jsonb_build_array(jsonb_build_object('category', p_category))
  ), shown as (
    select * from hits order by gmv desc, video_id limit 12 offset greatest(p_page, 0) * 12
  )
  select jsonb_build_object(
    'since', (select min(first_on) from public.tiktok_top_video),
    'all', (select count(*) from public.tiktok_top_video),
    'total', (select count(*) from hits),
    'categories', coalesce((select jsonb_object_agg(c.name, c.n) from (
      select p ->> 'category' as name, count(distinct video_id) as n
      from public.tiktok_top_video, jsonb_array_elements(item -> 'products') p where p ->> 'category' <> '' group by 1
    ) c), '{}'::jsonb),
    'items', coalesce((select jsonb_agg(item || jsonb_build_object('slot', slot, 'until', until) order by gmv desc, video_id) from shown), '[]'::jsonb)
  );
$$;
revoke all on function public.tiktok_video_collection(text, integer) from public, anon;
grant execute on function public.tiktok_video_collection(text, integer) to authenticated;
