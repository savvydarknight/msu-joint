create table public.admin_read_markers (
  admin_id uuid not null references auth.users(id) on delete cascade,
  section text not null,
  last_read_at timestamptz not null default now(),
  primary key (admin_id, section)
);

alter table public.admin_read_markers enable row level security;

create policy "service role only"
  on public.admin_read_markers
  for all
  using (false);
