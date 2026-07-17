-- Lets the chat UI reserve the exact box an image/video attachment will need
-- before it has loaded, instead of a generic placeholder that resizes (and
-- shifts surrounding content) once the real media arrives.
alter table public.messages
  add column if not exists attachment_width integer,
  add column if not exists attachment_height integer;
