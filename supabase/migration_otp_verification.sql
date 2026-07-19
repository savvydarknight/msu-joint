-- Replaces manual admin phone-verification review with real OTP codes
-- (SMS via Africa's Talking, email via Resend). One shared table for
-- both channels — codes are hashed, rate-limited, and attempt-limited.
create table if not exists public.verification_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  channel text not null check (channel in ('phone', 'email')),
  destination text not null,
  code_hash text not null,
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists verification_codes_lookup_idx
  on public.verification_codes (user_id, channel, created_at desc);

-- No RLS policies on purpose: this table is only ever touched by
-- server-side API routes using the service-role client. Regular
-- clients (anon/authenticated) get nothing.
alter table public.verification_codes enable row level security;

-- Old table from the original "change email" feature — superseded by
-- verification_codes above. Keep the drop commented out until you've
-- confirmed nothing else still queries it; safe to drop once ready:
-- drop table if exists public.email_change_requests;
