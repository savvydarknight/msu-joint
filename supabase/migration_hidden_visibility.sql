alter table public.categories add column if not exists hidden boolean not null default false;
alter table public.products add column if not exists hidden boolean not null default false;

update public.categories set hidden = true where slug = 'gas';
