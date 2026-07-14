-- ============================================================
--  UNIQUENESS: phone and whatsapp must not be shared across accounts.
--  username is already unique (schema.sql). email is enforced unique
--  by Supabase Auth itself (auth.users.email). Postgres UNIQUE
--  constraints allow multiple NULLs, so users without a phone/
--  whatsapp set are unaffected.
-- ============================================================

-- If duplicates already exist, this will fail — surface them first
-- so you know which accounts to fix before the constraint can apply.
do $$
declare
  dup_count integer;
begin
  select count(*) into dup_count from (
    select phone from public.profiles where phone is not null group by phone having count(*) > 1
  ) d;
  if dup_count > 0 then
    raise notice 'Found % duplicate phone number(s) — resolve these before re-running, the constraint below will fail otherwise.', dup_count;
  end if;

  select count(*) into dup_count from (
    select whatsapp from public.profiles where whatsapp is not null group by whatsapp having count(*) > 1
  ) d;
  if dup_count > 0 then
    raise notice 'Found % duplicate whatsapp number(s) — resolve these before re-running, the constraint below will fail otherwise.', dup_count;
  end if;
end $$;

alter table public.profiles drop constraint if exists profiles_phone_unique;
alter table public.profiles add constraint profiles_phone_unique unique (phone);

alter table public.profiles drop constraint if exists profiles_whatsapp_unique;
alter table public.profiles add constraint profiles_whatsapp_unique unique (whatsapp);
