create table public.subcategories (
  id uuid primary key default gen_random_uuid(),
  category_slug text not null references public.categories(slug) on delete cascade,
  name text not null,
  slug text not null,
  sort_order integer not null default 0,
  unique (category_slug, slug)
);

alter table public.subcategories enable row level security;

create policy "Anyone can view subcategories"
  on public.subcategories for select
  using (true);

alter table public.products add column if not exists subcategory text;
