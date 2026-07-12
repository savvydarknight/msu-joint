-- ============================================================
--  PRESENCE / LAST SEEN MIGRATION
--  Run this once in the Supabase SQL editor.
-- ============================================================

alter table public.profiles
  add column if not exists last_seen_at timestamptz;

-- No new RLS policy needed: public.profiles already has an UPDATE
-- policy scoped to auth.uid() = id ("Users can update their own
-- profile"), which covers writing this new column. The existing
-- SELECT policy already exposes full rows, so other participants
-- can read it too.
