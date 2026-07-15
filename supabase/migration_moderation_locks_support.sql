-- ============================================================
--  PHASE 1: PROFILE FIELD LOCKS, EMAIL VERIFICATION,
--  PRODUCT MODERATION, ADMIN SUPPORT CHAT
--  Run this once in the Supabase SQL editor.
-- ============================================================

-- ============================================================
--  PROFILE FIELD LOCKS
--  One row per (user, field). Tracks the last time a sensitive
--  field changed, plus an optional admin-imposed override.
--  A field is locked if now() < cooldown_until, OR admin_locked_forever,
--  OR now() < admin_locked_until.
-- ============================================================
create table public.profile_field_locks (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references public.profiles(id) on delete cascade,
  field_name            text not null check (field_name in ('phone', 'whatsapp', 'alt_phone', 'email')),
  last_changed_at       timestamptz,
  cooldown_until         timestamptz,
  admin_locked_until    timestamptz,
  admin_locked_forever  boolean not null default false,
  admin_note            text,
  updated_at            timestamptz not null default now(),
  unique (user_id, field_name)
);

create index profile_field_locks_user_idx on public.profile_field_locks (user_id);

create trigger profile_field_locks_updated_at
  before update on public.profile_field_locks
  for each row execute procedure public.handle_updated_at();

-- Call this after a successful field change to start the 14-day cooldown.
create or replace function public.touch_profile_field_lock(p_user_id uuid, p_field_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profile_field_locks (user_id, field_name, last_changed_at, cooldown_until)
  values (p_user_id, p_field_name, now(), now() + interval '14 days')
  on conflict (user_id, field_name)
  do update set last_changed_at = now(), cooldown_until = now() + interval '14 days';
end;
$$;

-- Returns true if the field is currently editable for that user.
create or replace function public.is_profile_field_editable(p_user_id uuid, p_field_name text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  lock_row public.profile_field_locks%rowtype;
begin
  select * into lock_row from public.profile_field_locks
  where user_id = p_user_id and field_name = p_field_name;

  if not found then
    return true;
  end if;

  if lock_row.admin_locked_forever then
    return false;
  end if;

  if lock_row.admin_locked_until is not null and now() < lock_row.admin_locked_until then
    return false;
  end if;

  if lock_row.cooldown_until is not null and now() < lock_row.cooldown_until then
    return false;
  end if;

  return true;
end;
$$;

alter table public.profile_field_locks enable row level security;

create policy "Users can view their own field locks"
  on public.profile_field_locks for select
  using (auth.uid() = user_id);

create policy "Admins can view all field locks"
  on public.profile_field_locks for select
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy "Admins can manage field locks"
  on public.profile_field_locks for all
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));


-- ============================================================
--  EMAIL CHANGE VERIFICATION
--  Email changes require a re-verification code before they take
--  effect, on top of the same 14-day cooldown as other fields.
-- ============================================================
create table public.email_change_requests (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  new_email     text not null,
  code          text not null,
  expires_at    timestamptz not null default now() + interval '15 minutes',
  verified_at   timestamptz,
  created_at    timestamptz not null default now()
);

create index email_change_requests_user_idx on public.email_change_requests (user_id, created_at desc);

alter table public.email_change_requests enable row level security;

create policy "Users can view their own email change requests"
  on public.email_change_requests for select
  using (auth.uid() = user_id);


-- ============================================================
--  PRODUCT MODERATION
-- ============================================================
alter table public.products drop constraint if exists products_status_check;
alter table public.products add constraint products_status_check
  check (status in ('pending_review', 'active', 'rejected', 'changes_requested', 'sold', 'inactive'));

alter table public.products alter column status set default 'pending_review';

alter table public.products add column if not exists rejection_reason text;
alter table public.products add column if not exists reviewed_by uuid references public.profiles(id) on delete set null;
alter table public.products add column if not exists reviewed_at timestamptz;

-- Buyers should only ever see approved, active listings.
drop policy if exists "Active products are viewable by everyone" on public.products;
create policy "Active products are viewable by everyone"
  on public.products for select
  using (status = 'active' or seller_id = auth.uid() or exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  ));


-- ============================================================
--  ADMIN SUPPORT CHAT
--  Reuses conversations/messages. A support thread has
--  is_support = true and seller_id left null (any admin can answer).
-- ============================================================
alter table public.conversations alter column seller_id drop not null;
alter table public.conversations add column if not exists is_support boolean not null default false;
alter table public.conversations add column if not exists claimed_by uuid references public.profiles(id) on delete set null;

drop policy if exists "Participants can view their conversations" on public.conversations;
create policy "Participants can view their conversations"
  on public.conversations for select
  using (
    auth.uid() = buyer_id
    or auth.uid() = seller_id
    or (is_support and exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  );

drop policy if exists "Buyers can start a conversation with a seller" on public.conversations;
create policy "Buyers can start a conversation with a seller"
  on public.conversations for insert
  with check (auth.uid() = buyer_id);

drop policy if exists "Participants can update their conversation" on public.conversations;
create policy "Participants can update their conversation"
  on public.conversations for update
  using (
    auth.uid() = buyer_id
    or auth.uid() = seller_id
    or (is_support and exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  );

drop policy if exists "Participants can view messages in their conversations" on public.messages;
create policy "Participants can view messages in their conversations"
  on public.messages for select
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

drop policy if exists "Participants can send messages in their conversations" on public.messages;
create policy "Participants can send messages in their conversations"
  on public.messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (
          c.buyer_id = auth.uid()
          or c.seller_id = auth.uid()
          or (c.is_support and exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
        )
    )
  );


-- ============================================================
--  NOTIFICATIONS: link to a product + a "chat admin" action
-- ============================================================
alter table public.notifications add column if not exists related_product_id uuid references public.products(id) on delete set null;
alter table public.notifications add column if not exists action_type text default 'none' check (action_type in ('none', 'chat_admin'));
