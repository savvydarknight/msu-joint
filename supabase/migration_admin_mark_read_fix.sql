drop policy if exists "Recipients can mark messages as read" on public.messages;
create policy "Recipients can mark messages as read"
  on public.messages for update
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (
          c.buyer_id = auth.uid()
          or c.seller_id = auth.uid()
          or (c.is_support and exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
        )
    )
  );
