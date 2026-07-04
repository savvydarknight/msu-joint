alter table public.messages drop constraint if exists message_has_content;
alter table public.messages add constraint message_has_content
  check (body is not null or attachment_url is not null or attachment_product_id is not null);
