-- ============================================================
--  BLOCKED USERS MIGRATION
--  Run this once in the Supabase SQL editor.
-- ============================================================

create table public.blocked_users (
  id          uuid primary key default gen_random_uuid(),
  blocker_id  uuid not null references public.profiles(id) on delete cascade,
  blocked_id  uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (blocker_id, blocked_id),
  constraint blocked_users_not_self check (blocker_id <> blocked_id)
);

create index blocked_users_blocker_idx on public.blocked_users (blocker_id);
create index blocked_users_blocked_idx on public.blocked_users (blocked_id);

alter table public.blocked_users enable row level security;

create policy "Users can view their own block list"
  on public.blocked_users for select
  using (auth.uid() = blocker_id);

create policy "Users can block others"
  on public.blocked_users for insert
  with check (auth.uid() = blocker_id);

create policy "Users can unblock people they blocked"
  on public.blocked_users for delete
  using (auth.uid() = blocker_id);

-- Helper used by the policies below: true if either party has blocked
-- the other, in either direction.
create or replace function public.is_blocked(user_a uuid, user_b uuid)
returns boolean as $$
  select exists (
    select 1 from public.blocked_users
    where (blocker_id = user_a and blocked_id = user_b)
       or (blocker_id = user_b and blocked_id = user_a)
  );
$$ language sql stable security definer;

-- ============================================================
--  REPLACE CONVERSATION/MESSAGE INSERT POLICIES TO RESPECT BLOCKS
-- ============================================================

drop policy if exists "Buyers can start a conversation with a seller" on public.conversations;
create policy "Buyers can start a conversation with a seller"
  on public.conversations for insert
  with check (
    auth.uid() = buyer_id
    and not public.is_blocked(buyer_id, seller_id)
  );

drop policy if exists "Participants can send messages in their conversations" on public.messages;
create policy "Participants can send messages in their conversations"
  on public.messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
        and not public.is_blocked(c.buyer_id, c.seller_id)
    )
  );
