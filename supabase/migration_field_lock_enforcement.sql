-- ============================================================
--  PHASE 3a: SERVER-SIDE FIELD LOCK ENFORCEMENT (trigger-level)
--  Blocks changes to phone/whatsapp/email on profiles unless the
--  field is currently editable per profile_field_locks. This runs
--  in the database itself, so it protects every write path —
--  API routes AND direct client-side Supabase calls alike.
--
--  Email is a special case: this trigger blocks ALL direct email
--  changes. Email can only change via the verification-code flow,
--  which sets a session-local flag to bypass this trigger for the
--  single statement that applies the verified change.
-- ============================================================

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
    -- Bypass granted: caller (verification RPC or auth-sync trigger) is
    -- already the authority on this change and handles locking itself.
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_enforce_field_locks on public.profiles;
create trigger profiles_enforce_field_locks
  before update on public.profiles
  for each row execute procedure public.enforce_profile_field_locks();

-- Convenience RPC for client apps to fetch lock status for the
-- fields shown on the profile edit page (used to grey out inputs
-- and show a countdown before the write is even attempted).
create or replace function public.get_profile_field_locks(p_user_id uuid)
returns table (
  field_name text,
  editable boolean,
  cooldown_until timestamptz,
  admin_locked_until timestamptz,
  admin_locked_forever boolean,
  admin_note text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select f.name,
         public.is_profile_field_editable(p_user_id, f.name),
         l.cooldown_until,
         l.admin_locked_until,
         l.admin_locked_forever,
         l.admin_note
  from (values ('phone'), ('whatsapp'), ('email')) as f(name)
  left join public.profile_field_locks l
    on l.user_id = p_user_id and l.field_name = f.name;
end;
$$;
