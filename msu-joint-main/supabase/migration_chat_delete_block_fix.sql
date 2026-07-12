create or replace function public.touch_conversation_on_message()
returns trigger as $$
begin
  update public.conversations
  set last_message_at = new.created_at,
      buyer_deleted_at = null,
      seller_deleted_at = null
  where id = new.conversation_id;
  return new;
end;
$$ language plpgsql security definer;

create or replace function public.enforce_not_blocked_on_message()
returns trigger language plpgsql as $$
declare
  other_party uuid;
begin
  select case when c.buyer_id = new.sender_id then c.seller_id else c.buyer_id end
  into other_party
  from public.conversations c
  where c.id = new.conversation_id;

  if exists (
    select 1 from public.blocked_users
    where (blocker_id = new.sender_id and blocked_id = other_party)
       or (blocker_id = other_party and blocked_id = new.sender_id)
  ) then
    raise exception 'You can''t message this user.' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists messages_block_check_trigger on public.messages;
create trigger messages_block_check_trigger
  before insert on public.messages
  for each row execute function public.enforce_not_blocked_on_message();
