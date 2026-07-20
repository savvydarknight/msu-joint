-- The existing unique constraints only checked phone-vs-phone and
-- whatsapp-vs-whatsapp separately, so the same real number could be
-- registered as one account's phone AND another account's WhatsApp
-- (or swapped between two accounts entirely). This closes that gap by
-- checking a number against BOTH columns on every other row.
create or replace function public.check_phone_whatsapp_uniqueness()
returns trigger language plpgsql as $$
begin
  if new.phone is not null and exists (
    select 1 from public.profiles
    where id != new.id and (phone = new.phone or whatsapp = new.phone)
  ) then
    raise exception 'phone_number_already_in_use';
  end if;

  if new.whatsapp is not null and exists (
    select 1 from public.profiles
    where id != new.id and (phone = new.whatsapp or whatsapp = new.whatsapp)
  ) then
    raise exception 'whatsapp_number_already_in_use';
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_phone_whatsapp_uniqueness on public.profiles;
create trigger enforce_phone_whatsapp_uniqueness
before insert or update on public.profiles
for each row execute function public.check_phone_whatsapp_uniqueness();
