create table public.product_reports (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason      text not null,
  status      text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at  timestamptz not null default now()
);

create index product_reports_product_idx on public.product_reports (product_id);
create index product_reports_status_idx on public.product_reports (status);

alter table public.product_reports enable row level security;

create policy "Authenticated users can report products"
  on public.product_reports for insert
  with check (auth.uid() = reporter_id);

create policy "Reporters can view their own reports"
  on public.product_reports for select
  using (auth.uid() = reporter_id);
