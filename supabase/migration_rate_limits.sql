create or replace function public.enforce_message_rate_limit()
returns trigger language plpgsql as $$
declare
  recent_count integer;
begin
  select count(*) into recent_count
  from public.messages
  where sender_id = new.sender_id
    and created_at > now() - interval '30 seconds';

  if recent_count >= 20 then
    raise exception 'Slow down — too many messages sent in a short time.' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists messages_rate_limit_trigger on public.messages;
create trigger messages_rate_limit_trigger
  before insert on public.messages
  for each row execute function public.enforce_message_rate_limit();

create or replace function public.enforce_conversation_report_rate_limit()
returns trigger language plpgsql as $$
declare
  recent_count integer;
begin
  select count(*) into recent_count
  from public.conversation_reports
  where reporter_id = new.reporter_id
    and created_at > now() - interval '1 hour';

  if recent_count >= 10 then
    raise exception 'Too many reports submitted. Try again later.' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists conversation_reports_rate_limit_trigger on public.conversation_reports;
create trigger conversation_reports_rate_limit_trigger
  before insert on public.conversation_reports
  for each row execute function public.enforce_conversation_report_rate_limit();

create or replace function public.enforce_product_report_rate_limit()
returns trigger language plpgsql as $$
declare
  recent_count integer;
begin
  select count(*) into recent_count
  from public.product_reports
  where reporter_id = new.reporter_id
    and created_at > now() - interval '1 hour';

  if recent_count >= 10 then
    raise exception 'Too many reports submitted. Try again later.' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists product_reports_rate_limit_trigger on public.product_reports;
create trigger product_reports_rate_limit_trigger
  before insert on public.product_reports
  for each row execute function public.enforce_product_report_rate_limit();
