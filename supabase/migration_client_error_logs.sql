create table public.client_error_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  app text not null,
  user_id uuid references auth.users(id) on delete set null,
  context text not null,
  message text not null,
  stack text,
  url text,
  user_agent text,
  extra jsonb
);

create index client_error_logs_created_at_idx on public.client_error_logs (created_at desc);
create index client_error_logs_app_idx on public.client_error_logs (app);

alter table public.client_error_logs enable row level security;

create policy "service role only"
  on public.client_error_logs
  for all
  using (false);
