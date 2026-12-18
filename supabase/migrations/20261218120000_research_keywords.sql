-- Riset Produk: trending keywords from TikTok Shop Seller Center (Produk > Produk potensial > Kata kunci trending).
-- One delivery replaces the previous one; members read, admins import.

create table public.research_keywords (
  id text primary key,                       -- TikTok's lead id
  keyword text not null,
  category text,                             -- level 1 category
  subcategory text,                          -- level 2
  leaf text,                                 -- level 3
  source text,                               -- "Sumber prospek" (Tren global, Permintaan belum terpenuhi, ...)
  tags text[] not null default '{}',         -- badges shown with the keyword (Pencarian teratas, ...)
  search_volume int not null default 0,
  active_products int not null default 0,
  rank int not null,
  images text[] not null default '{}',
  collected_at timestamptz not null default now()
);

create index research_keywords_rank on public.research_keywords (rank);

alter table public.research_keywords enable row level security;

create policy "members read research keywords"
  on public.research_keywords for select to authenticated
  using (true);

create policy "admin manages research keywords"
  on public.research_keywords for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Replaces everything in one transaction, so a failed import never leaves half a list behind.
create or replace function public.research_replace_keywords(p_rows jsonb)
returns int
language plpgsql
security invoker
set search_path = public
as $$
declare
  saved int;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang boleh mengimpor kata kunci.';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'Tidak ada kata kunci untuk disimpan.';
  end if;

  delete from public.research_keywords where true;

  insert into public.research_keywords (id, keyword, category, subcategory, leaf, source, tags, search_volume, active_products, rank, images)
  select
    r->>'id',
    r->>'keyword',
    r->>'category',
    r->>'subcategory',
    r->>'leaf',
    r->>'source',
    coalesce(array(select jsonb_array_elements_text(r->'tags')), '{}'),
    coalesce((r->>'search_volume')::int, 0),
    coalesce((r->>'active_products')::int, 0),
    (r->>'rank')::int,
    coalesce(array(select jsonb_array_elements_text(r->'images')), '{}')
  from jsonb_array_elements(p_rows) r;

  get diagnostics saved = row_count;
  return saved;
end;
$$;

revoke all on function public.research_replace_keywords(jsonb) from public, anon;
grant execute on function public.research_replace_keywords(jsonb) to authenticated;
