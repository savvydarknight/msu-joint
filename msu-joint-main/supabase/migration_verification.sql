-- ============================================================
--  SELLER VERIFICATION + CATEGORY FIELDS MIGRATION
--  Run this once in the Supabase SQL editor.
-- ============================================================

-- ── Seller verification ──────────────────────────────────────
-- A seller must have a verified Kenyan phone number before they can
-- list products. Verification is reviewed manually by an admin.

alter table public.profiles
  add column if not exists verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'pending', 'verified', 'rejected')),
  add column if not exists verification_submitted_at timestamptz,
  add column if not exists verification_reviewed_at timestamptz,
  add column if not exists verification_rejection_reason text;

create index if not exists profiles_verification_status_idx on public.profiles (verification_status);

-- The base schema's existing "Users can update their own profile" policy
-- has no WITH CHECK clause, so it permits updating any column once
-- auth.uid() = id passes — including verification_status. RLS policies
-- alone can't safely restrict this (Postgres OR's permissive policies
-- together, so a broader existing policy would override a narrower one).
-- A trigger is the reliable way to enforce this regardless of how many
-- policies exist.
create or replace function public.guard_verification_status()
returns trigger as $$
begin
  -- The admin app's service-role client is exempt (auth.role() returns
  -- 'service_role' for it, bypassing this guard entirely).
  if auth.role() = 'service_role' then
    return new;
  end if;

  -- Regular users may only move themselves into 'pending'. Any other
  -- change to verification_status (including by the user themselves)
  -- is silently reverted to the previous value.
  if new.verification_status is distinct from old.verification_status then
    if new.verification_status != 'pending' then
      new.verification_status := old.verification_status;
    else
      new.verification_submitted_at := now();
    end if;
  end if;

  -- Review metadata is admin-only; a regular client can never set these.
  if new.verification_reviewed_at is distinct from old.verification_reviewed_at then
    new.verification_reviewed_at := old.verification_reviewed_at;
  end if;
  if new.verification_rejection_reason is distinct from old.verification_rejection_reason then
    new.verification_rejection_reason := old.verification_rejection_reason;
  end if;

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists guard_verification_status_trigger on public.profiles;
create trigger guard_verification_status_trigger
  before update on public.profiles
  for each row execute function public.guard_verification_status();

-- ── Category-specific product fields ─────────────────────────
-- Flexible JSONB bag for fields that only make sense for specific
-- categories (e.g. accommodation rate period, electronics brand).
-- Validation of *which* keys are expected per category happens in the
-- application layer, not in SQL, so new category fields don't require
-- a migration to add.

alter table public.products
  add column if not exists category_fields jsonb not null default '{}'::jsonb;
