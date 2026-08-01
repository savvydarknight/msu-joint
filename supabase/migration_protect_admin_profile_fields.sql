create or replace function public.protect_admin_only_profile_fields()
returns trigger language plpgsql security definer as $$
declare
  acting_is_admin boolean;
begin
  if auth.uid() is null then
    return new;
  end if;

  select (role = 'admin') into acting_is_admin from public.profiles where id = auth.uid();

  if not coalesce(acting_is_admin, false) then
    new.role := old.role;
    new.is_banned := old.is_banned;
    new.verification_status := old.verification_status;
    new.verification_submitted_at := old.verification_submitted_at;
    new.verification_reviewed_at := old.verification_reviewed_at;
    new.verification_rejection_reason := old.verification_rejection_reason;
    new.email_verified := old.email_verified;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_admin_only_profile_fields on public.profiles;
create trigger protect_admin_only_profile_fields
  before update on public.profiles
  for each row execute function public.protect_admin_only_profile_fields();
