-- Riset Produk: AI content studio and posting queue.
-- Admin only for now, and every row already has an owner, so opening this to members later is a policy change.

-- "Karakter akun": how the creator talks on one of their accounts.
create table public.research_personas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  greeting text not null default '' check (char_length(greeting) <= 40),
  pronoun text not null default '' check (char_length(pronoun) <= 20),
  style text not null default '' check (char_length(style) <= 300),
  created_at timestamptz not null default now()
);
alter table public.research_personas enable row level security;
create policy "admin manages own research personas"
  on public.research_personas for all to authenticated
  using (public.is_admin() and owner_id = auth.uid())
  with check (public.is_admin() and owner_id = auth.uid());

-- One generated content package; the same row then travels through the posting queue.
create table public.research_contents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id uuid references public.research_products(id) on delete set null,
  product_title text not null,
  product_url text,
  image_url text,
  persona_name text,
  platform text not null,
  angle text not null,
  duration_sec integer not null,
  output jsonb not null,
  status text not null default 'siap' check (status in ('siap', 'rekam', 'terjadwal', 'tayang')),
  scheduled_at timestamptz,
  post_url text check (post_url is null or char_length(post_url) <= 500),
  views integer check (views is null or views >= 0),
  likes integer check (likes is null or likes >= 0),
  orders integer check (orders is null or orders >= 0),
  notes text not null default '' check (char_length(notes) <= 1000),
  created_at timestamptz not null default now()
);
create index research_contents_owner_time on public.research_contents (owner_id, created_at desc);
alter table public.research_contents enable row level security;
create policy "admin manages own research contents"
  on public.research_contents for all to authenticated
  using (public.is_admin() and owner_id = auth.uid())
  with check (public.is_admin() and owner_id = auth.uid());
