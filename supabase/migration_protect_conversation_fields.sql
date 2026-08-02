create or replace function public.protect_admin_only_conversation_fields()
returns trigger language plpgsql security definer as $$
declare
  acting_is_admin boolean;
begin
  if auth.uid() is null then
    return new;
  end if;

  select (role = 'admin') into acting_is_admin from public.profiles where id = auth.uid();

  if not coalesce(acting_is_admin, false) then
    new.buyer_id := old.buyer_id;
    new.seller_id := old.seller_id;
    new.is_support := old.is_support;
    new.claimed_by := old.claimed_by;
    new.buyer_deleted_at := old.buyer_deleted_at;
    new.seller_deleted_at := old.seller_deleted_at;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_admin_only_conversation_fields on public.conversations;
create trigger protect_admin_only_conversation_fields
  before update on public.conversations
  for each row execute function public.protect_admin_only_conversation_fields();
