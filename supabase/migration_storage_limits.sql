-- Enforce image size/type limits at the storage layer, since client-side
-- checks alone can be bypassed by calling the Supabase API directly.
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'product-images';
