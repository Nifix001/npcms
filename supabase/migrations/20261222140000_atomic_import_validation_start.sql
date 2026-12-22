begin;

-- Start a new validation job in a single transaction. Both existing
-- functions enforce actor/state access; begin also checks the open edition.
-- The validation result remains advisory, not registration authorization.
create or replace function public.create_and_begin_import_validation(
  p_edition_id uuid,
  p_state_id uuid,
  p_file_name text,
  p_total_rows integer,
  p_input_hash text
)
returns public.import_jobs
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_job public.import_jobs;
begin
  v_job := public.create_import_job(p_edition_id, p_state_id, p_file_name);
  return public.begin_import_validation(v_job.id, p_total_rows, p_input_hash);
end;
$function$;

revoke all on function
  public.create_and_begin_import_validation(uuid, uuid, text, integer, text)
  from public, anon, authenticated;

grant execute on function
  public.create_and_begin_import_validation(uuid, uuid, text, integer, text)
  to authenticated;

commit;
