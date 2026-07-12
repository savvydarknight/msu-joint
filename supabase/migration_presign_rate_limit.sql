create table if not exists public.storage_presign_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists storage_presign_log_user_created_idx
  on public.storage_presign_log (user_id, created_at desc);

create or replace function public.enforce_presign_rate_limit(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count integer;
begin
  delete from public.storage_presign_log
  where created_at < now() - interval '1 day';

  select count(*) into recent_count
  from public.storage_presign_log
  where user_id = p_user_id
    and created_at > now() - interval '60 seconds';

  if recent_count >= 30 then
    raise exception 'Too many upload requests. Slow down and try again shortly.' using errcode = 'P0001';
  end if;

  insert into public.storage_presign_log (user_id) values (p_user_id);
end;
$$;
