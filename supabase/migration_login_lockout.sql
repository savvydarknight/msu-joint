-- ============================================================
--  LOGIN BRUTE-FORCE PROTECTION
--  Supabase Auth's signInWithPassword doesn't expose failed-attempt
--  events to user-land triggers, so this can't be enforced at the
--  auth.users level. Instead, apps route login through a server API
--  route that checks this table before calling Supabase Auth, and
--  records every attempt (success or fail) after.
-- ============================================================

create table public.login_attempts (
  id          uuid primary key default gen_random_uuid(),
  identifier  text not null,  -- normalized email (lowercased)
  ip          text,
  success     boolean not null,
  created_at  timestamptz not null default now()
);

create index login_attempts_identifier_idx on public.login_attempts (identifier, created_at desc);
create index login_attempts_ip_idx on public.login_attempts (ip, created_at desc);

alter table public.login_attempts enable row level security;
-- No client access at all — only the server-side route (using the
-- service-role key) reads/writes this table.

-- Returns true if this identifier (and/or IP) is currently locked out.
create or replace function public.is_login_locked_out(p_identifier text, p_ip text)
returns table (locked boolean, retry_after_seconds integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_failures integer;
  oldest_relevant timestamptz;
  window_seconds integer := 900; -- 15 minutes
  max_attempts integer := 5;
begin
  delete from public.login_attempts where created_at < now() - interval '7 days';

  select count(*), min(created_at) into recent_failures, oldest_relevant
  from public.login_attempts
  where success = false
    and created_at > now() - (window_seconds || ' seconds')::interval
    and (identifier = p_identifier or (p_ip is not null and ip = p_ip));

  if recent_failures >= max_attempts then
    return query select true, greatest(0, window_seconds - extract(epoch from (now() - oldest_relevant))::integer);
  end if;

  return query select false, 0;
end;
$$;

-- Admin gets a stricter lockout: fewer attempts, longer cooldown.
-- Admin accounts are the highest-value target, so the tolerance for
-- repeated failures is intentionally much lower.
create or replace function public.is_admin_login_locked_out(p_identifier text, p_ip text)
returns table (locked boolean, retry_after_seconds integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_failures integer;
  oldest_relevant timestamptz;
  window_seconds integer := 1800; -- 30 minutes
  max_attempts integer := 3;
begin
  select count(*), min(created_at) into recent_failures, oldest_relevant
  from public.login_attempts
  where success = false
    and created_at > now() - (window_seconds || ' seconds')::interval
    and (identifier = p_identifier or (p_ip is not null and ip = p_ip));

  if recent_failures >= max_attempts then
    return query select true, greatest(0, window_seconds - extract(epoch from (now() - oldest_relevant))::integer);
  end if;

  return query select false, 0;
end;
$$;
