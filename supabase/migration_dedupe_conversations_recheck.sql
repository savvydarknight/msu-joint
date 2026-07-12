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
alter table public.conversations drop constraint if exists conversations_buyer_seller_key;
alter table public.conversations add constraint conversations_buyer_seller_key unique (buyer_id, seller_id);
