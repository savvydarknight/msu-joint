-- Migration: remove 'Excellent' from allowed product conditions.
-- Existing rows with condition = 'Excellent' are remapped to 'Like New'
-- before the constraint is tightened, so no data is orphaned.

update public.products set condition = 'Like New' where condition = 'Excellent';

alter table public.products drop constraint if exists products_condition_check;
alter table public.products add constraint products_condition_check
  check (condition in ('New', 'Like New', 'Good', 'Fair', 'N/A'));
