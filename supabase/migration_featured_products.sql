-- Lets admins pick which products appear in the homepage carousel,
-- instead of it defaulting to the most recently posted items.
alter table public.products
  add column if not exists is_featured boolean not null default false,
  add column if not exists featured_order integer;

create index if not exists products_featured_idx
  on public.products (featured_order)
  where is_featured = true;
