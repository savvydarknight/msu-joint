create or replace function public.protect_admin_only_product_fields()
returns trigger language plpgsql security definer as $$
declare
  acting_is_admin boolean;
begin
  if auth.uid() is null then
    return new;
  end if;

  select (role = 'admin') into acting_is_admin from public.profiles where id = auth.uid();

  if not coalesce(acting_is_admin, false) then
    new.is_featured := old.is_featured;
    new.featured_order := old.featured_order;
    new.hidden := old.hidden;
    new.views := old.views;

    if old.status not in ('active', 'sold', 'inactive') or new.status not in ('active', 'sold', 'inactive') then
      new.status := old.status;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_admin_only_product_fields on public.products;
create trigger protect_admin_only_product_fields
  before update on public.products
  for each row execute function public.protect_admin_only_product_fields();
