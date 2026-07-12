-- ============================================================
--  HOTFIX v2: profiles.email did not exist, but the field-lock
--  trigger (migration_field_lock_enforcement.sql) references it.
--  Without this, EVERY profile update (not just email) currently
--  fails at the database level. Run this immediately.
--
--  v2: fixes an ordering bug in the previous version of this file
--  where the backfill UPDATE ran before the corrected trigger was
--  in place, so the old trigger blocked it. If you already ran v1
--  and it failed with "email_change_requires_verification", that's
--  expected — nothing was applied, just re-run this whole file.
-- ============================================================

alter table public.profiles add column if not exists email text;

-- Re-apply the field-lock trigger function with the email branch fixed
-- FIRST, before anything touches profiles.email below.
create or replace function public.enforce_profile_field_locks()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.phone is distinct from old.phone then
    if not public.is_profile_field_editable(old.id, 'phone') then
      raise exception 'phone_locked' using errcode = 'P0001';
    end if;
    perform public.touch_profile_field_lock(old.id, 'phone');
  end if;

  if new.whatsapp is distinct from old.whatsapp then
    if not public.is_profile_field_editable(old.id, 'whatsapp') then
      raise exception 'whatsapp_locked' using errcode = 'P0001';
    end if;
    perform public.touch_profile_field_lock(old.id, 'whatsapp');
  end if;

  if new.email is distinct from old.email then
    if coalesce(current_setting('app.allow_email_change', true), 'false') <> 'true' then
      raise exception 'email_change_requires_verification' using errcode = 'P0001';
    end if;
    -- Bypass granted: caller is already the authority on this change.
  end if;

  return new;
end;
$$;

-- Bypass for this one-time backfill statement.
select set_config('app.allow_email_change', 'true', true);

update public.profiles p
set email = u.email
from auth.users u
where p.id = u.id and p.email is distinct from u.email;

-- Keep profiles.email in sync whenever auth.users.email changes
-- through any path other than our own verified-change flow
-- (e.g. Supabase's built-in auth email update).
create or replace function public.sync_profile_email_from_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform set_config('app.allow_email_change', 'true', true);
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

drop trigger if exists auth_users_sync_profile_email on auth.users;
create trigger auth_users_sync_profile_email
  after update of email on auth.users
  for each row execute procedure public.sync_profile_email_from_auth();
