-- Creates one real account per app: seller, buyer (main site), admin.
-- Run once in Supabase SQL Editor. Passwords are hashed properly and
-- emails are pre-confirmed, so you can log in immediately on each app.
--
-- The handle_new_user trigger (already in your schema) fires on these
-- inserts and creates the matching `profiles` row automatically, reading
-- the role straight out of raw_user_meta_data below — no manual profile
-- insert needed, no risk of the role getting out of sync.
--
-- >>> CHANGE THE EMAILS AND PASSWORDS BELOW BEFORE RUNNING. <<<

create extension if not exists pgcrypto;

-- 1. Seller account (msu-joint-seller app)
with new_user as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
    'seller@msujoint.com', crypt('ChangeMe123!', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Demo Seller","role":"seller"}',
    now(), now(), '', '', '', ''
  )
  returning id, instance_id
)
insert into auth.identities (
  id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select gen_random_uuid(), id, id::text,
       jsonb_build_object('sub', id::text, 'email', 'seller@msujoint.com'),
       'email', now(), now(), now()
from new_user;

-- 2. Buyer account (msu-joint-main app)
with new_user as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
    'buyer@msujoint.com', crypt('ChangeMe123!', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Demo Buyer","role":"buyer"}',
    now(), now(), '', '', '', ''
  )
  returning id, instance_id
)
insert into auth.identities (
  id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select gen_random_uuid(), id, id::text,
       jsonb_build_object('sub', id::text, 'email', 'buyer@msujoint.com'),
       'email', now(), now(), now()
from new_user;

-- 3. Admin account (msu-joint-admin app)
with new_user as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
    'admin@msujoint.com', crypt('ChangeMe123!', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Demo Admin","role":"admin"}',
    now(), now(), '', '', '', ''
  )
  returning id, instance_id
)
insert into auth.identities (
  id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select gen_random_uuid(), id, id::text,
       jsonb_build_object('sub', id::text, 'email', 'admin@msujoint.com'),
       'email', now(), now(), now()
from new_user;

-- Sanity check: confirm all three profiles were created with the right roles
select u.email, p.role, p.name
from auth.users u
join public.profiles p on p.id = u.id
where u.email in ('seller@msujoint.com', 'buyer@msujoint.com', 'admin@msujoint.com');
