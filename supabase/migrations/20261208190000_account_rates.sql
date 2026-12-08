-- GMV an admin typed from a creator's own affiliate dashboard (millions of rupiah, last 30 days), used for the price suggestion.
create table public.account_rates (
  handle text primary key,
  gmv_juta numeric not null check (gmv_juta >= 0),
  updated_at timestamptz not null default now()
);
alter table public.account_rates enable row level security;
create policy "admin manages account rates"
  on public.account_rates for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
