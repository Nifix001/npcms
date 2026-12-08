create extension if not exists pg_trgm
with schema extensions;

alter table public.participants
add column search_text text
generated always as (
  lower(
    surname || ' ' ||
    first_name || ' ' ||
    coalesce(other_names, '') || ' ' ||
    registration_id || ' ' ||
    admission_number
  )
) stored;

create index participants_search_trgm_idx
on public.participants
using gin (
  search_text extensions.gin_trgm_ops
)
where deleted_at is null;

