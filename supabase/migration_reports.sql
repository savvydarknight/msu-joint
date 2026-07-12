-- ============================================================
--  CONVERSATION REPORTS MIGRATION
--  Run this once in the Supabase SQL editor.
-- ============================================================

create table public.conversation_reports (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  reporter_id     uuid not null references public.profiles(id) on delete cascade,
  reason          text,
  status          text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at      timestamptz not null default now()
);

create index conversation_reports_conversation_idx on public.conversation_reports (conversation_id);
create index conversation_reports_status_idx on public.conversation_reports (status);

alter table public.conversation_reports enable row level security;

create policy "Participants can report their own conversations"
  on public.conversation_reports for insert
  with check (
    auth.uid() = reporter_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

create policy "Reporters can view their own reports"
  on public.conversation_reports for select
  using (auth.uid() = reporter_id);

-- No update/delete policy for regular users — reports are reviewed by
-- admins directly in Supabase for now, until an admin UI exists.
