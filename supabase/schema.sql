-- ============================================================
--  MSU Joint – Supabase Schema
--  Run this in Supabase SQL Editor (Database → SQL Editor)
-- ============================================================

-- ── Extensions ───────────────────────────────────────────────
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm"; -- for fast text search on products


-- ============================================================
--  PROFILES
--  Mirrors auth.users (created automatically by Supabase Auth).
--  One row per user, linked via id = auth.users.id.
-- ============================================================
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  name          text not null,
  username      text unique,
  phone         text,
  whatsapp      text,
  location      text,
  bio           text,
  avatar_url    text,
  role          text not null default 'buyer' check (role in ('buyer', 'seller', 'admin')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Index for fast username lookup
create index profiles_username_idx on public.profiles (username);

-- Auto-update updated_at
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

-- Auto-create a profile row when a new user signs up via Supabase Auth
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

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ============================================================
--  CATEGORIES  (static reference table)
-- ============================================================
create table public.categories (
  id      serial primary key,
  name    text not null unique,
  slug    text not null unique,
  icon    text
);

insert into public.categories (name, slug, icon) values
  ('Electronics',   'electronics',   'Laptop'),
  ('Phones',        'phones',        'Smartphone'),
  ('Books',         'books',         'BookOpen'),
  ('Accommodation', 'accommodation', 'Home'),
  ('Clothing',      'clothing',      'ShoppingBag'),
  ('Food',          'food',          'Utensils'),
  ('Other',         'other',         'Package');


-- ============================================================
--  LOCATIONS  (static reference table)
-- ============================================================
create table public.locations (
  id    serial primary key,
  label text not null unique,
  value text not null unique
);

insert into public.locations (label, value) values
  ('College Campus', 'college-campus'),
  ('Niles',          'niles'),
  ('Sunrise',        'sunrise'),
  ('Nyawita',        'nyawita'),
  ('Market',         'market'),
  ('Green Valley',   'green-valley'),
  ('RAM',            'ram'),
  ('Coptic',         'coptic'),
  ('Lela',           'lela'),
  ('Mabungo',        'mabungo'),
  ('Luanda',         'luanda'),
  ('Ebusakami',      'ebusakami'),
  ('Chulaimbo',      'chulaimbo'),
  ('Siriba Campus',  'siriba-campus'),
  ('Mbwa Kali',      'mbwa-kali'),
  ('Daraja Mbili',   'daraja-mbili');


-- ============================================================
--  PRODUCTS
-- ============================================================
create table public.products (
  id            uuid primary key default uuid_generate_v4(),
  seller_id     uuid not null references public.profiles(id) on delete cascade,
  title         text not null check (char_length(title) <= 200),
  description   text check (char_length(description) <= 1500),
  price_amount  numeric(12, 2) not null check (price_amount >= 0),
  price_label   text not null,               -- e.g. "KSh 35,000" or "KSh 8,000/month"
  category      text not null references public.categories(slug),
  condition     text check (condition in ('New', 'Like New', 'Excellent', 'Good', 'Fair', 'N/A')),
  location      text references public.locations(value),
  status        text not null default 'active' check (status in ('active', 'sold', 'inactive')),
  image_url     text,                         -- primary image
  images        text[] default '{}',          -- all images including primary
  views         integer not null default 0,
  whatsapp      text,
  phone         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Indexes
create index products_seller_id_idx  on public.products (seller_id);
create index products_category_idx   on public.products (category);
create index products_status_idx     on public.products (status);
create index products_created_at_idx on public.products (created_at desc);
-- Full-text search index
create index products_search_idx     on public.products
  using gin ((to_tsvector('english', coalesce(title,'') || ' ' || coalesce(description,''))));

create trigger products_updated_at
  before update on public.products
  for each row execute procedure public.handle_updated_at();

-- Helper: increment view count safely (call from API, not client)
create or replace function public.increment_product_views(product_id uuid)
returns void language sql security definer as $$
  update public.products set views = views + 1 where id = product_id;
$$;


-- ============================================================
--  NOTIFICATIONS
-- ============================================================
create table public.notifications (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  title       text not null,
  body        text,
  type        text default 'info' check (type in ('info', 'success', 'warning', 'error')),
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);

create index notifications_user_id_idx on public.notifications (user_id, created_at desc);


-- ============================================================
--  NOTIFICATION PREFERENCES
-- ============================================================
create table public.notification_preferences (
  user_id            uuid primary key references public.profiles(id) on delete cascade,
  email_new_inquiry  boolean not null default true,
  email_product_sold boolean not null default true,
  push_enabled       boolean not null default false,
  updated_at         timestamptz not null default now()
);

create trigger notification_preferences_updated_at
  before update on public.notification_preferences
  for each row execute procedure public.handle_updated_at();

-- Auto-create preferences row for every new profile
create or replace function public.handle_new_profile()
returns trigger language plpgsql security definer as $$
begin
  insert into public.notification_preferences (user_id)
  values (new.id);
  return new;
end;
$$;

create trigger on_profile_created
  after insert on public.profiles
  for each row execute procedure public.handle_new_profile();


-- ============================================================
--  ROW LEVEL SECURITY (RLS)
-- ============================================================

-- PROFILES
alter table public.profiles enable row level security;

create policy "Public profiles are viewable by everyone"
  on public.profiles for select using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update using (auth.uid() = id);


-- PRODUCTS
alter table public.products enable row level security;

create policy "Active products are viewable by everyone"
  on public.products for select using (status = 'active' or seller_id = auth.uid());

create policy "Sellers can insert their own products"
  on public.products for insert with check (
    auth.uid() = seller_id
    and exists (select 1 from public.profiles where id = auth.uid() and role in ('seller', 'admin'))
  );

create policy "Sellers can update their own products"
  on public.products for update using (auth.uid() = seller_id);

create policy "Sellers can delete their own products"
  on public.products for delete using (auth.uid() = seller_id);


-- CATEGORIES & LOCATIONS (read-only for everyone)
alter table public.categories enable row level security;
create policy "Categories are viewable by everyone" on public.categories for select using (true);

alter table public.locations enable row level security;
create policy "Locations are viewable by everyone" on public.locations for select using (true);


-- NOTIFICATIONS
alter table public.notifications enable row level security;

create policy "Users can view their own notifications"
  on public.notifications for select using (auth.uid() = user_id);

create policy "Users can update their own notifications"
  on public.notifications for update using (auth.uid() = user_id);


-- NOTIFICATION PREFERENCES
alter table public.notification_preferences enable row level security;

create policy "Users can view their own preferences"
  on public.notification_preferences for select using (auth.uid() = user_id);

create policy "Users can update their own preferences"
  on public.notification_preferences for update using (auth.uid() = user_id);


-- ============================================================
--  STORAGE BUCKET  (run separately in Supabase Storage UI
--  or uncomment if using service-role key)
-- ============================================================
-- insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true);
-- create policy "Anyone can view product images"
--   on storage.objects for select using (bucket_id = 'product-images');
-- create policy "Authenticated sellers can upload images"
--   on storage.objects for insert with check (
--     bucket_id = 'product-images' and auth.role() = 'authenticated'
--   );
-- create policy "Sellers can delete their own images"
--   on storage.objects for delete using (
--     bucket_id = 'product-images' and auth.uid()::text = (storage.foldername(name))[1]
--   );
