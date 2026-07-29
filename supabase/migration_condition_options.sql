create table public.condition_options (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  sort_order integer not null default 0
);

insert into public.condition_options (label, sort_order) values
  ('New', 0),
  ('Like New', 1),
  ('Good', 2),
  ('Fair', 3),
  ('N/A', 4);

alter table public.condition_options enable row level security;

create policy "Anyone can view condition options"
  on public.condition_options for select
  using (true);
