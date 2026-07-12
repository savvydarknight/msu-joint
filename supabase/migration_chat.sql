-- ============================================================
--  CHAT SYSTEM MIGRATION
--  Run this once in the Supabase SQL editor.
-- ============================================================

-- CONVERSATIONS
-- One conversation per (buyer, seller, product) trio. Buyers can message
-- a seller about a specific product; re-opening the same product/seller
-- pair reuses the same thread instead of creating a new one.
create table public.conversations (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid references public.products(id) on delete set null,
  buyer_id      uuid not null references public.profiles(id) on delete cascade,
  seller_id     uuid not null references public.profiles(id) on delete cascade,
  last_message_at timestamptz not null default now(),
  buyer_deleted_at  timestamptz,
  seller_deleted_at timestamptz,
  created_at    timestamptz not null default now(),
  unique (product_id, buyer_id, seller_id)
);

create index conversations_buyer_idx on public.conversations (buyer_id, last_message_at desc);
create index conversations_seller_idx on public.conversations (seller_id, last_message_at desc);

-- MESSAGES
create table public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id       uuid not null references public.profiles(id) on delete cascade,
  body            text,
  attachment_url  text,
  attachment_type text check (attachment_type in ('image', 'video', 'file')),
  attachment_name text,
  read_at         timestamptz,
  created_at      timestamptz not null default now(),
  constraint message_has_content check (body is not null or attachment_url is not null)
);

create index messages_conversation_idx on public.messages (conversation_id, created_at);

-- Keep conversations.last_message_at in sync so the chat list can sort
-- without joining messages every time.
create or replace function public.touch_conversation_on_message()
returns trigger as $$
begin
  update public.conversations
  set last_message_at = new.created_at
  where id = new.conversation_id;
  return new;
end;
$$ language plpgsql security definer;

create trigger messages_touch_conversation
  after insert on public.messages
  for each row execute function public.touch_conversation_on_message();

-- ============================================================
--  ROW LEVEL SECURITY
-- ============================================================

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

create policy "Participants can view their conversations"
  on public.conversations for select
  using (auth.uid() = buyer_id or auth.uid() = seller_id);

create policy "Buyers can start a conversation with a seller"
  on public.conversations for insert
  with check (auth.uid() = buyer_id);

create policy "Participants can update their conversation"
  on public.conversations for update
  using (auth.uid() = buyer_id or auth.uid() = seller_id);

create policy "Participants can view messages in their conversations"
  on public.messages for select
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

create policy "Participants can send messages in their conversations"
  on public.messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

create policy "Recipients can mark messages as read"
  on public.messages for update
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

-- ============================================================
--  REALTIME
-- ============================================================

alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.conversations;

-- ============================================================
--  STORAGE BUCKET FOR CHAT ATTACHMENTS
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit)
values ('chat-attachments', 'chat-attachments', true, 26214400) -- 25MB
on conflict (id) do nothing;

create policy "Authenticated users can upload chat attachments"
  on storage.objects for insert
  with check (bucket_id = 'chat-attachments' and auth.role() = 'authenticated');

create policy "Anyone can view chat attachments"
  on storage.objects for select
  using (bucket_id = 'chat-attachments');

create policy "Senders can delete their own chat attachments"
  on storage.objects for delete
  using (bucket_id = 'chat-attachments' and auth.uid()::text = (storage.foldername(name))[1]);
