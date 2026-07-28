drop policy if exists "Buyers can start a conversation with a seller" on public.conversations;
create policy "Buyers can start a conversation with a seller"
  on public.conversations for insert
  with check (
    auth.uid() = buyer_id
    or (is_support and exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  );
