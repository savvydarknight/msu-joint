-- ============================================================
--  REPLY-TO MIGRATION
--  Run this once in the Supabase SQL editor.
-- ============================================================

alter table public.messages
  add column if not exists reply_to_message_id uuid references public.messages(id) on delete set null;

create index if not exists messages_reply_to_idx on public.messages (reply_to_message_id);

-- No new RLS policy needed: this column is covered by the existing
-- select/insert policies on public.messages, which are scoped per row
-- (not per column).
