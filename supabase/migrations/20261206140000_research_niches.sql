-- "Niche saya": search terms an admin keeps on the Riset page (private to the signed-in admin).
create table public.research_niches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  term text not null check (char_length(term) between 2 and 60),
  created_at timestamptz not null default now()
);
create unique index research_niches_owner_term on public.research_niches (owner_id, lower(term));
alter table public.research_niches enable row level security;
create policy "admin manages own research niches"
  on public.research_niches for all to authenticated
  using (public.is_admin() and owner_id = auth.uid())
  with check (public.is_admin() and owner_id = auth.uid());
