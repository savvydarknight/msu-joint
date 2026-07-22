-- Our own email verification flag, decoupled from Supabase auth's native
-- email_confirmed_at / email_confirm. That field is controlled by
-- Supabase's built-in "Confirm email" setting and its own confirmation
-- link emails — a second, competing verification system we don't own
-- and shouldn't read from. This column is the only source of truth the
-- app itself uses.

alter table public.profiles
  add column if not exists email_verified boolean not null default false;
