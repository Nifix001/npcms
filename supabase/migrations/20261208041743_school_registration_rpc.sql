create or replace function public.register_school(
  p_state_id uuid,
  p_name text,
  p_lga text,
  p_address text,
  p_school_type public.school_type,
  p_principal_name text default null,
  p_contact_person text default null,
  p_phone text default null,
  p_email text default null
)
returns public.schools
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_school public.schools;
begin

  insert into public.schools (
    state_id,
    name,
    lga,
    address,
    school_type,
    principal_name,
    contact_person,
    phone,
    email
  )
  values (
    p_state_id,
    p_name,
    p_lga,
    p_address,
    p_school_type,
    p_principal_name,
    p_contact_person,
    p_phone,
    p_email
  )
  returning * into v_school;

  return v_school;

end;
$$;

revoke all on function public.register_school(
  uuid,
  text,
  text,
  text,
  public.school_type,
  text,
  text,
  text,
  text
)
from public, anon, authenticated;

grant execute on function public.register_school(
  uuid,
  text,
  text,
  text,
  public.school_type,
  text,
  text,
  text,
  text
)
to authenticated;