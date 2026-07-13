-- ============================================================
--  SERVER-SIDE PROFILE FIELD GUARDS
--  Client-side validation can always be bypassed (devtools, direct
--  API calls). These CHECK constraints are the real backstop and
--  apply no matter which app or code path writes to profiles.
-- ============================================================

-- SQL equivalent of lib/phone.ts's normalizeKenyanPhone, so the
-- signup trigger (which only ever sees raw metadata, no app code)
-- can normalize before insert. Returns null for anything invalid —
-- phone is optional at signup, so we drop bad input rather than
-- blocking account creation over it.
create or replace function public.normalize_kenyan_phone(raw text)
returns text
language plpgsql
immutable
as $$
declare
  digits text;
  rest text;
begin
  if raw is null or btrim(raw) = '' then
    return null;
  end if;

  digits := regexp_replace(btrim(raw), '[\s\-\(\)]', '', 'g');
  digits := regexp_replace(digits, '^\+', '');
  digits := regexp_replace(digits, '[^0-9]', '', 'g');

  if digits = '' then
    return null;
  end if;

  if left(digits, 3) = '254' then
    rest := substring(digits from 4);
    if left(rest, 1) = '0' then
      rest := substring(rest from 2);
    end if;
    if length(rest) = 9 and left(rest, 1) in ('7', '1') then
      return '+254' || rest;
    end if;
    return null;
  end if;

  if left(digits, 1) = '0' and length(digits) = 10 then
    rest := substring(digits from 2);
    if left(rest, 1) in ('7', '1') then
      return '+254' || rest;
    end if;
    return null;
  end if;

  if length(digits) = 9 and left(digits, 1) in ('7', '1') then
    return '+254' || digits;
  end if;

  return null;
end;
$$;

-- Existing rows may already hold raw, unnormalized numbers (e.g. from
-- seller signup, which never normalized). Fix them up before the
-- constraint below would otherwise reject the table's own data.
update public.profiles set phone = public.normalize_kenyan_phone(phone) where phone is not null;
update public.profiles set whatsapp = public.normalize_kenyan_phone(whatsapp) where whatsapp is not null;

-- Normalize phone at signup time too, so future rows are always clean.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, username, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'username', null),
    public.normalize_kenyan_phone(new.raw_user_meta_data->>'phone')
  );
  return new;
end;
$$;

alter table public.profiles drop constraint if exists profiles_name_check;
alter table public.profiles add constraint profiles_name_check
  check (char_length(name) between 1 and 100);

alter table public.profiles drop constraint if exists profiles_username_check;
alter table public.profiles add constraint profiles_username_check
  check (username is null or username ~ '^[a-zA-Z0-9_]{3,20}$');

alter table public.profiles drop constraint if exists profiles_phone_check;
alter table public.profiles add constraint profiles_phone_check
  check (phone is null or phone ~ '^\+254[17][0-9]{8}$');

alter table public.profiles drop constraint if exists profiles_whatsapp_check;
alter table public.profiles add constraint profiles_whatsapp_check
  check (whatsapp is null or whatsapp ~ '^\+254[17][0-9]{8}$');

alter table public.profiles drop constraint if exists profiles_location_check;
alter table public.profiles add constraint profiles_location_check
  check (location is null or char_length(location) <= 150);

alter table public.profiles drop constraint if exists profiles_bio_check;
alter table public.profiles add constraint profiles_bio_check
  check (bio is null or char_length(bio) <= 1000);
