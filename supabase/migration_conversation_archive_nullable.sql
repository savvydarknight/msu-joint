-- buyer_id/seller_id were NOT NULL but their FK said "on delete set null" —
-- a direct contradiction. Deleting a profile with any archived conversation
-- failed outright ("violates not-null constraint") because Postgres tried
-- to null the reference and the column refused it. Archived transcripts are
-- meant to survive account deletion, so the reference is what should go
-- null, not the row.
alter table public.conversation_archives alter column buyer_id drop not null;
alter table public.conversation_archives alter column seller_id drop not null;
