-- Migration: add 'buyer' role, keep seller/admin signup wiring intact.
-- Safe to run on an existing database — only alters/replaces, nothing is recreated from scratch.

-- 1. Allow 'buyer' in profiles.role, default new rows to 'buyer'
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('buyer', 'seller', 'admin'));
alter table public.profiles alter column role set default 'buyer';

-- 2. Signup trigger: read role from auth metadata (sellers/admins must pass it explicitly),
--    fall back to 'buyer' for anyone who doesn't (e.g. main site signups).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, username, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'username', null),
    coalesce(new.raw_user_meta_data->>'phone', null),
    case
      when new.raw_user_meta_data->>'role' in ('buyer', 'seller', 'admin')
        then new.raw_user_meta_data->>'role'
      else 'buyer'
    end
  );
  return new;
end;
$$;

-- 3. Tighten product inserts: only seller/admin profiles may create products
--    (previously any authenticated user could, including buyers).
drop policy if exists "Sellers can insert their own products" on public.products;
create policy "Sellers can insert their own products"
  on public.products for insert with check (
    auth.uid() = seller_id
    and exists (select 1 from public.profiles where id = auth.uid() and role in ('seller', 'admin'))
  );
