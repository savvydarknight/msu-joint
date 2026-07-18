-- Lets admins disable any account (buyer, seller, or admin) without having
-- to permanently delete it. Login is rejected for banned accounts.
alter table public.profiles
  add column if not exists is_banned boolean not null default false;
