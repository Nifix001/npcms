begin;

-- =====================================================
-- NPCMS PHASE 3.6.6 SECURITY CORRECTION
-- PARTICIPANT VERIFICATION ROLE SCOPE
-- =====================================================

create or replace function public.review_participant_verification(
  p_participant_id uuid,
  p_decision text,
  p_review_remarks text default null
)
returns table (
  history_id uuid,
  participant_id uuid,
  previous_status public.verification_status,
  verification_status public.verification_status,
  verified_at timestamptz,
  verified_by uuid
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_role public.admin_role;
  v_state_id uuid;
  v_previous_status public.verification_status;
  v_decision public.verification_status;
  v_remarks text;
  v_reviewed_at timestamptz;
  v_verified_at timestamptz;
  v_verified_by uuid;
  v_history_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required'
      using errcode = '28000';
  end if;

  v_role := private.current_admin_role();

  if v_role is null
    or v_role not in (
      'SUPER_ADMIN',
      'NATIONAL_ADMIN',
      'STATE_ADMIN'
    )
  then
    raise exception 'An authorized administrator account is required'
      using errcode = '42501';
  end if;

  if v_role = 'NATIONAL_ADMIN' then
    raise exception 'National administrators have read-only verification access'
      using errcode = '42501';
  end if;

  if p_participant_id is null then
    raise exception 'Participant ID is required';
  end if;

  v_decision := upper(btrim(coalesce(p_decision, '')))::public.verification_status;

  if v_decision not in (
    'VERIFIED',
    'REJECTED',
    'CORRECTION_REQUIRED'
  ) then
    raise exception 'Invalid verification decision';
  end if;

  v_remarks := nullif(
    btrim(coalesce(p_review_remarks, '')),
    ''
  );

  if v_remarks is not null
    and char_length(v_remarks) > 2000
  then
    raise exception 'Review remarks cannot exceed 2000 characters';
  end if;

  if v_decision in ('REJECTED', 'CORRECTION_REQUIRED')
    and v_remarks is null
  then
    raise exception 'Remarks are required for rejection or correction';
  end if;

  -- National administrators have read-only verification access.
  -- Super administrators and state administrators may make decisions,
  -- subject to the participant's state jurisdiction.

  case v_decision
    when 'VERIFIED' then
      if v_role not in (
        'SUPER_ADMIN',
        'STATE_ADMIN'
      ) then
        raise exception 'Not authorized to verify participants'
          using errcode = '42501';
      end if;

    when 'REJECTED' then
      if v_role not in (
        'SUPER_ADMIN',
        'STATE_ADMIN'
      ) then
        raise exception 'Not authorized to reject participants'
          using errcode = '42501';
      end if;

    when 'CORRECTION_REQUIRED' then
      if v_role not in (
        'SUPER_ADMIN',
        'STATE_ADMIN'
      ) then
        raise exception 'Not authorized to request participant corrections'
          using errcode = '42501';
      end if;
  end case;

  -- Lock the participant before recording any decision.
  -- State is derived from the participant, never supplied by the caller.

  select
    p.state_id,
    p.verification_status
  into
    v_state_id,
    v_previous_status
  from public.participants as p
  where p.id = p_participant_id
    and p.deleted_at is null
  for update;

  if not found then
    raise exception 'Participant was not found or is archived';
  end if;

  if coalesce(
    private.can_access_state(v_state_id),
    false
  ) is not true then
    raise exception 'You are not authorized to review this participant'
      using errcode = '42501';
  end if;

  v_reviewed_at := clock_timestamp();

  if v_decision = 'VERIFIED' then
    v_verified_at := v_reviewed_at;
    v_verified_by := v_user_id;
  else
    v_verified_at := null;
    v_verified_by := null;
  end if;

  -- Insert immutable history and update current status atomically.

  insert into public.participant_verification_history (
    participant_id,
    state_id,
    previous_status,
    decision,
    remarks,
    reviewed_by,
    reviewed_at
  )
  values (
    p_participant_id,
    v_state_id,
    v_previous_status,
    v_decision,
    v_remarks,
    v_user_id,
    v_reviewed_at
  )
  returning id into v_history_id;

  update public.participants
  set
    verification_status = v_decision,
    verification_remarks = v_remarks,
    verified_at = v_verified_at,
    verified_by = v_verified_by,
    updated_by = v_user_id,
    updated_at = v_reviewed_at
  where id = p_participant_id
    and state_id = v_state_id;

  return query
  select
    v_history_id,
    p_participant_id,
    v_previous_status,
    v_decision,
    v_verified_at,
    v_verified_by;
end;
$function$;

-- Only authenticated users may invoke the RPC.
revoke all on function
  public.review_participant_verification(uuid, text, text)
from public, anon, authenticated;

grant execute on function
  public.review_participant_verification(uuid, text, text)
to authenticated;

commit;
