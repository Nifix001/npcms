begin;

create or replace function public.record_participant_thumbprint_capture(
  p_participant_id uuid,
  p_thumb_position text,
  p_capture_status text,
  p_capture_source text,
  p_quality smallint default null,
  p_device_id text default null
)
returns table (
  out_capture_id uuid,
  out_enrollment_id uuid,
  out_biometric_status public.biometric_status
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_state_id uuid;
  v_enrollment_id uuid;
  v_capture_id uuid;
  v_current_thumb_count integer;
  v_biometric_status public.biometric_status;
begin
  -- Authenticate and authorize the administrator.
  if v_user_id is null then
    raise exception 'Authentication required'
      using errcode = '28000';
  end if;

  if coalesce(private.is_active_admin(), false) is not true then
    raise exception 'An active administrator account is required'
      using errcode = '42501';
  end if;

  -- Validate the capture request.
  if p_participant_id is null
    or p_thumb_position is null
    or p_thumb_position not in ('LEFT', 'RIGHT')
    or p_capture_status is null
    or p_capture_status not in ('CAPTURED', 'FAILED')
    or p_capture_source is null
    or p_capture_source <> 'SIMULATED'
    or (p_quality is not null and p_quality not between 0 and 100)
    or (
      p_device_id is not null
      and (
        pg_catalog.btrim(p_device_id) = ''
        or pg_catalog.char_length(p_device_id) > 200
      )
    )
  then
    raise exception 'Invalid biometric capture information'
      using errcode = '22023';
  end if;

  -- Lock the participant to serialize concurrent thumb captures.
  select p.state_id
    into v_state_id
  from public.participants as p
  where p.id = p_participant_id
    and p.deleted_at is null
  for update;

  if not found then
    raise exception 'Participant not found or archived';
  end if;

  if coalesce(private.can_access_state(v_state_id), false) is not true then
    raise exception 'You are not authorized to capture biometrics for this participant'
      using errcode = '42501';
  end if;

  -- Find the active enrollment.
  select e.id
    into v_enrollment_id
  from public.participant_biometric_enrollments as e
  where e.participant_id = p_participant_id
    and e.state_id = v_state_id
    and e.archived_at is null
  for update;

  -- Create one when this participant has no active enrollment.
  if not found then
    insert into public.participant_biometric_enrollments (
      participant_id,
      state_id,
      created_by,
      updated_by
    )
    values (
      p_participant_id,
      v_state_id,
      v_user_id,
      v_user_id
    )
    returning id into v_enrollment_id;
  end if;

  -- A failed attempt is recorded but never becomes current.
  -- It does not replace an existing successful thumbprint.
  if p_capture_status = 'CAPTURED' then
    update public.participant_biometric_captures
    set is_current = false
    where enrollment_id = v_enrollment_id
      and thumb_position = p_thumb_position
      and is_current = true
      and archived_at is null;
  end if;

  insert into public.participant_biometric_captures (
    enrollment_id,
    state_id,
    thumb_position,
    capture_status,
    capture_source,
    quality,
    device_id,
    captured_by,
    captured_at,
    is_current
  )
  values (
    v_enrollment_id,
    v_state_id,
    p_thumb_position,
    p_capture_status,
    p_capture_source,
    p_quality,
    nullif(pg_catalog.btrim(p_device_id), ''),
    v_user_id,
    pg_catalog.clock_timestamp(),
    p_capture_status = 'CAPTURED'
  )
  returning id into v_capture_id;

  -- Count successful current captures, independently of thumb side.
  select count(*)
    into v_current_thumb_count
  from public.participant_biometric_captures as c
  where c.enrollment_id = v_enrollment_id
    and c.capture_status = 'CAPTURED'
    and c.is_current = true
    and c.archived_at is null;

  -- Derive the overall enrolment status.
  v_biometric_status :=
    case
      when v_current_thumb_count >= 2
        then 'ENROLLED'::public.biometric_status
      when v_current_thumb_count = 1
        then 'PARTIALLY_ENROLLED'::public.biometric_status
      else 'NOT_ENROLLED'::public.biometric_status
    end;

  -- Update enrollment audit metadata.
  update public.participant_biometric_enrollments
  set
    updated_by = v_user_id,
    updated_at = pg_catalog.clock_timestamp()
  where id = v_enrollment_id;

  -- Update only biometric status and general audit metadata.
  -- Verification fields are deliberately untouched.
  update public.participants
  set
    biometric_status = v_biometric_status,
    updated_by = v_user_id,
    updated_at = pg_catalog.clock_timestamp()
  where id = p_participant_id
    and deleted_at is null;

  return query
  select
    v_capture_id,
    v_enrollment_id,
    v_biometric_status;
end;
$function$;

revoke all on function public.record_participant_thumbprint_capture(
  uuid, text, text, text, smallint, text
) from public, anon, authenticated;

grant execute on function public.record_participant_thumbprint_capture(
  uuid, text, text, text, smallint, text
) to authenticated;

comment on function public.record_participant_thumbprint_capture(
  uuid, text, text, text, smallint, text
) is
  'Records an authorized left or right thumbprint capture attempt, preserves capture history, and transactionally updates biometric enrolment status.';

commit;
