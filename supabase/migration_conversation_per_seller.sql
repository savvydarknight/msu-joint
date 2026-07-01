-- One conversation per (buyer, seller) pair regardless of which product
-- started it — previously conversations were keyed by (product_id, buyer_id,
-- seller_id), so messaging the same seller about a different product opened
-- a duplicate thread. product_id on conversations now only records which
-- product the thread originally started from.

-- Collapse any existing duplicate (buyer, seller) threads into one before
-- tightening the constraint. Keeps the oldest conversation, moves all
-- messages from the newer duplicates into it, deletes the duplicates.
do $$
declare
  dup record;
  keep_id uuid;
begin
  for dup in
    select buyer_id, seller_id, array_agg(id order by created_at) as ids
    from public.conversations
    group by buyer_id, seller_id
    having count(*) > 1
  loop
    keep_id := dup.ids[1];
    update public.messages
      set conversation_id = keep_id
      where conversation_id = any(dup.ids[2:array_length(dup.ids, 1)]);
    delete from public.conversations
      where id = any(dup.ids[2:array_length(dup.ids, 1)]);
  end loop;
end $$;

alter table public.conversations drop constraint if exists conversations_product_id_buyer_id_seller_id_key;
alter table public.conversations add constraint conversations_buyer_seller_key unique (buyer_id, seller_id);

-- Let a message carry a shared-product card so re-opening chat with the
-- same seller from a different product surfaces the new product inline
-- instead of forking the thread.
alter table public.messages drop constraint if exists messages_attachment_type_check;
alter table public.messages add constraint messages_attachment_type_check
  check (attachment_type in ('image', 'video', 'file', 'product'));

alter table public.messages
  add column if not exists attachment_product_id uuid references public.products(id) on delete set null;
