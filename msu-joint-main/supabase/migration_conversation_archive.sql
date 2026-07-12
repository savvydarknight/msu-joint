-- Compact, append-only record of a conversation after both participants
-- have deleted it. One row per conversation, transcript as a single text
-- blob instead of one row per message — this is the only thing kept once
-- a conversation is fully purged, so it stays cheap at scale.
create table public.conversation_archives (
  id          uuid primary key,
  buyer_id    uuid not null references public.profiles(id) on delete set null,
  seller_id   uuid not null references public.profiles(id) on delete set null,
  product_id  uuid references public.products(id) on delete set null,
  started_at  timestamptz not null,
  archived_at timestamptz not null default now(),
  transcript  text not null
);

alter table public.conversation_archives enable row level security;

-- The uploader's own-folder check on chat-attachments was comparing
-- auth.uid() to the conversation id (the first path segment), not the
-- uploader id, so it never matched anyone. Fixed to compare against the
-- uploader-id segment that's actually in the filename.
drop policy if exists "Senders can delete their own chat attachments" on storage.objects;
create policy "Senders can delete their own chat attachments"
  on storage.objects for delete
  using (
    bucket_id = 'chat-attachments'
    and auth.uid()::text = left(split_part(name, '/', 2), 36)
  );
