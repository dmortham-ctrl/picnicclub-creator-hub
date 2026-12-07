-- Riset Produk "Tren minggu ini": one list per kind and segment, replaced on each refresh.
create table public.research_trends (
  kind text not null check (kind in ('hashtag', 'video')),
  segment text not null,
  items jsonb not null,
  fetched_at timestamptz not null default now(),
  primary key (kind, segment)
);
alter table public.research_trends enable row level security;
create policy "admin manages research trends"
  on public.research_trends for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Same secret gate as the other functions of the daily job (no service_role key on the server).
create or replace function public.research_trends_state(p_secret text)
returns table (kind text, segment text, fetched_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  return query select t.kind, t.segment, t.fetched_at from public.research_trends t;
end;
$$;

create or replace function public.research_save_trends(p_secret text, p_kind text, p_segment text, p_items jsonb)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.research_secret_ok(p_secret) then raise exception 'forbidden' using errcode = '42501'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then raise exception 'items must be a non-empty json array'; end if;
  insert into public.research_trends (kind, segment, items, fetched_at)
  values (p_kind, p_segment, p_items, now())
  on conflict (kind, segment) do update set items = excluded.items, fetched_at = excluded.fetched_at;
end;
$$;

revoke all on function public.research_trends_state(text), public.research_save_trends(text, text, text, jsonb) from public;
grant execute on function public.research_trends_state(text), public.research_save_trends(text, text, text, jsonb) to anon, authenticated;
