-- ============================================================
--  MSU Joint – Storage setup for the SELLER app
--  Run this once in Supabase SQL Editor (same project as schema.sql).
--
--  Why this lives here: schema.sql (in msu-joint-main) already had this
--  bucket commented out as "run separately". The seller app's product
--  create/edit forms now actually upload files, so this needs to exist
--  before uploads will work. Safe to re-run: drops + recreates each
--  policy so it can't fail with a "policy already exists" error.
-- ============================================================

-- ── product-images bucket ──────────────────────────────────
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Anyone can view product images" on storage.objects;
create policy "Anyone can view product images"
  on storage.objects for select using (bucket_id = 'product-images');

drop policy if exists "Authenticated sellers can upload product images" on storage.objects;
create policy "Authenticated sellers can upload product images"
  on storage.objects for insert with check (
    bucket_id = 'product-images'
    and exists (select 1 from public.profiles where id = auth.uid() and role in ('seller', 'admin'))
  );

drop policy if exists "Sellers can delete their own product images" on storage.objects;
create policy "Sellers can delete their own product images"
  on storage.objects for delete using (
    bucket_id = 'product-images' and auth.uid()::text = (storage.foldername(name))[1]
  );


-- ── avatars bucket (profile photos) ────────────────────────
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "Anyone can view avatars" on storage.objects;
create policy "Anyone can view avatars"
  on storage.objects for select using (bucket_id = 'avatars');

drop policy if exists "Authenticated users can upload their own avatar" on storage.objects;
create policy "Authenticated users can upload their own avatar"
  on storage.objects for insert with check (
    bucket_id = 'avatars' and auth.role() = 'authenticated'
  );

drop policy if exists "Users can replace their own avatar" on storage.objects;
create policy "Users can replace their own avatar"
  on storage.objects for update using (
    bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users can delete their own avatar" on storage.objects;
create policy "Users can delete their own avatar"
  on storage.objects for delete using (
    bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]
  );
