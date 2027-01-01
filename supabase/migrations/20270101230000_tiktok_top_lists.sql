-- TikTok Shop's best selling videos and affiliate creators in Indonesia, refreshed daily by the same job as the
-- product rankings. Each list is read and replaced whole, so it is kept as one document.
create table public.tiktok_top_list (
  kind text not null check (kind in ('videos', 'creators')),
  slot text not null check (slot in ('1D', '7D', '30D')),
  until date not null,
  saved_on date not null,
  items jsonb not null default '[]'::jsonb,
  primary key (kind, slot)
);
alter table public.tiktok_top_list enable row level security;
create policy "admin reads top lists" on public.tiktok_top_list for select to authenticated using (public.is_admin());

create function public.tiktok_api_save_top(p_secret text, p_day date, p_kind text, p_slot text, p_until date, p_items jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into public.tiktok_top_list (kind, slot, until, saved_on, items) values (p_kind, p_slot, p_until, p_day, p_items)
  on conflict (kind, slot) do update set until = excluded.until, saved_on = excluded.saved_on, items = excluded.items;
end;
$$;

-- As before, plus which of these lists are saved.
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
    'tops', coalesce((select jsonb_agg(jsonb_build_object('kind', t.kind, 'slot', t.slot, 'saved_on', t.saved_on)) from public.tiktok_top_list t), '[]'::jsonb),
    'connection', (select jsonb_build_object('tokens', c.tokens, 'access_expires_at', c.access_expires_at) from public.tiktok_creator_connection c),
    'shop', (select jsonb_build_object('tokens', s.tokens, 'access_expires_at', s.access_expires_at, 'cipher', s.shop_cipher) from public.tiktok_shop_connection s)
  );
end;
$$;
