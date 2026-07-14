-- ============================================================
--  CATEGORY / LOCATION ORDERING
-- ============================================================

alter table public.categories add column if not exists sort_order integer;
alter table public.locations add column if not exists sort_order integer;

-- Backfill using existing id order (their current effective display order)
update public.categories set sort_order = t.rn
from (select id, row_number() over (order by id) as rn from public.categories) t
where public.categories.id = t.id and public.categories.sort_order is null;

update public.locations set sort_order = t.rn
from (select id, row_number() over (order by id) as rn from public.locations) t
where public.locations.id = t.id and public.locations.sort_order is null;

alter table public.categories alter column sort_order set default 0;
alter table public.locations alter column sort_order set default 0;
