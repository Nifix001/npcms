begin;

-- =====================================================
-- NPCMS PHASE 3.6.4
-- BIOMETRIC EXEMPTION WORKFLOW
-- =====================================================

-- Retain every request, including rejected requests, for audit history.

create table public.participant_biometric_exemptions (
  id uuid primary key default gen_random_uuid(),

  participant_id uuid not null,
  state_id uuid not null,

  reason text not null
    check (
      reason in (
        'PHYSICAL_LIMITATION',
        'PERSISTENT_CAPTURE_FAILURE',
        'OTHER'
      )
    ),

  description text not null
    check (
      char_length(btrim(description)) between 10 and 2000
    ),

  evidence_document_id uuid not null
    references public.participant_documents(id)
    on delete restrict,

  status text not null default 'PENDING'
    check (status in ('PENDING', 'APPROVED', 'REJECTED')),

  requested_by uuid not null
    references public.profiles(id)
    on delete restrict,

  requested_at timestamptz not null default now(),

  reviewed_by uuid
    references public.profiles(id)
    on delete restrict,

  reviewed_at timestamptz,

  review_remarks text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint participant_biometric_exemptions_participant_state_fk
    foreign key (participant_id, state_id)
    references public.participants(id, state_id)
    on delete restrict,

  constraint participant_biometric_exemptions_review_valid
    check (
      (
        status = 'PENDING'
        and reviewed_by is null
        and reviewed_at is null
        and review_remarks is null
      )
      or
      (
        status in ('APPROVED', 'REJECTED')
        and reviewed_by is not null
        and reviewed_at is not null
        and review_remarks is not null
        and char_length(btrim(review_remarks)) between 1 and 1000
      )
    )
);

-- One pending or approved exemption per participant.
-- Rejected requests remain available for historical review.

create unique index participant_biometric_exemptions_active_idx
  on public.participant_biometric_exemptions(participant_id)
  where status in ('PENDING', 'APPROVED');

create index participant_biometric_exemptions_state_history_idx
  on public.participant_biometric_exemptions(state_id, requested_at desc);

create index participant_biometric_exemptions_participant_history_idx
  on public.participant_biometric_exemptions(participant_id, requested_at desc);


-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table public.participant_biometric_exemptions
  enable row level security;

create policy "Administrators read authorized biometric exemptions"
on public.participant_biometric_exemptions
for select
to authenticated
using (private.can_access_state(state_id));

-- All writes go through the controlled RPCs below.

revoke all on table public.participant_biometric_exemptions
from public, anon, authenticated;

grant select on table public.participant_biometric_exemptions
to authenticated;


-- =====================================================
-- REQUEST BIOMETRIC EXEMPTION
-- =====================================================

create or replace function public.request_participant_biometric_exemption(
  p_participant_id uuid,
  p_reason text,
  p_description text,
  p_evidence_document_id uuid
)
returns table (
  exemption_id uuid,
  exemption_status text,
  biometric_status public.biometric_status
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_role public.admin_role;
  v_state_id uuid;
  v_reason text;
  v_description text;
  v_exemption_id uuid;
  v_biometric_status public.biometric_status;
  v_enrollment_id uuid;
  v_captured_thumbs integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required'
      using errcode = '28000';
  end if;

  v_role := private.current_admin_role();

  if v_role is null
    or v_role not in ('SUPER_ADMIN', 'NATIONAL_ADMIN', 'STATE_ADMIN')
  then
    raise exception 'An authorized administrator account is required'
      using errcode = '42501';
  end if;

  if p_participant_id is null
    or p_evidence_document_id is null
  then
    raise exception 'Participant and evidence document are required';
  end if;

  v_reason := upper(btrim(coalesce(p_reason, '')));
  v_description := btrim(coalesce(p_description, ''));

  if v_reason not in (
    'PHYSICAL_LIMITATION',
    'PERSISTENT_CAPTURE_FAILURE',
    'OTHER'
  ) then
    raise exception 'Invalid biometric exemption reason';
  end if;

  if char_length(v_description) not between 10 and 2000 then
    raise exception 'Description must be between 10 and 2000 characters';
  end if;

  -- Lock the participant first. Capture operations use the same
  -- participant lock, preventing a concurrent capture/request race.

  select p.state_id
    into v_state_id
  from public.participants as p
  where p.id = p_participant_id
    and p.deleted_at is null
  for update;

  if not found then
    raise exception 'Participant was not found or is archived';
  end if;

  if coalesce(private.can_access_state(v_state_id), false) is not true then
    raise exception 'You are not authorized to access this participant'
      using errcode = '42501';
  end if;

  -- Evidence must be a finalized, current exemption evidence document
  -- belonging to this exact participant and state.

  if not exists (
    select 1
    from public.participant_documents as d
    where d.id = p_evidence_document_id
      and d.participant_id = p_participant_id
      and d.state_id = v_state_id
      and d.document_type = 'BIOMETRIC_EXEMPTION_EVIDENCE'
      and d.bucket_id = 'participant-exemption-evidence'
      and d.upload_status = 'READY'
      and d.is_current = true
      and d.storage_deleted_at is null
  ) then
    raise exception 'A finalized current exemption evidence document is required';
  end if;

  -- Both thumbs already enrolled means exemption is not applicable.

  select e.id
    into v_enrollment_id
  from public.participant_biometric_enrollments as e
  where e.participant_id = p_participant_id
    and e.state_id = v_state_id
    and e.archived_at is null
  limit 1;

  if v_enrollment_id is not null then
    select count(distinct c.thumb_position)::integer
      into v_captured_thumbs
    from public.participant_biometric_captures as c
    where c.enrollment_id = v_enrollment_id
      and c.state_id = v_state_id
      and c.capture_status = 'CAPTURED'
      and c.is_current = true
      and c.archived_at is null;
  else
    v_captured_thumbs := 0;
  end if;

  if v_captured_thumbs >= 2 then
    raise exception 'Both thumbprints are already enrolled';
  end if;

  if exists (
    select 1
    from public.participant_biometric_exemptions as x
    where x.participant_id = p_participant_id
      and x.status in ('PENDING', 'APPROVED')
  ) then
    raise exception 'An active biometric exemption already exists';
  end if;

  insert into public.participant_biometric_exemptions (
    participant_id,
    state_id,
    reason,
    description,
    evidence_document_id,
    requested_by
  )
  values (
    p_participant_id,
    v_state_id,
    v_reason,
    v_description,
    p_evidence_document_id,
    v_user_id
  )
  returning id into v_exemption_id;

  update public.participants
  set
    biometric_status = 'EXEMPTION_PENDING',
    updated_by = v_user_id,
    updated_at = clock_timestamp()
  where id = p_participant_id
    and state_id = v_state_id;

  select p.biometric_status
    into v_biometric_status
  from public.participants as p
  where p.id = p_participant_id
    and p.state_id = v_state_id;

  return query
    select
      v_exemption_id,
      'PENDING'::text,
      v_biometric_status;
end;
$function$;


-- =====================================================
-- REVIEW BIOMETRIC EXEMPTION
-- =====================================================

create or replace function public.review_participant_biometric_exemption(
  p_exemption_id uuid,
  p_decision text,
  p_review_remarks text
)
returns table (
  exemption_id uuid,
  exemption_status text,
  biometric_status public.biometric_status
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_role public.admin_role;
  v_decision text;
  v_remarks text;
  v_participant_id uuid;
  v_state_id uuid;
  v_enrollment_id uuid;
  v_captured_thumbs integer;
  v_biometric_status public.biometric_status;
begin
  if v_user_id is null then
    raise exception 'Authentication required'
      using errcode = '28000';
  end if;

  v_role := private.current_admin_role();

  if v_role is null
    or v_role not in ('SUPER_ADMIN', 'NATIONAL_ADMIN', 'STATE_ADMIN')
  then
    raise exception 'An authorized administrator account is required'
      using errcode = '42501';
  end if;

  v_decision := upper(btrim(coalesce(p_decision, '')));
  v_remarks := btrim(coalesce(p_review_remarks, ''));

  if v_decision not in ('APPROVED', 'REJECTED') then
    raise exception 'Invalid exemption decision';
  end if;

  if char_length(v_remarks) not between 1 and 1000 then
    raise exception 'Review remarks must be between 1 and 1000 characters';
  end if;

  if p_exemption_id is null then
    raise exception 'Exemption ID is required';
  end if;

  -- Read identifiers first, then lock participant before exemption.
  -- This preserves the same lock order as the request/capture workflow.

  select x.participant_id, x.state_id
    into v_participant_id, v_state_id
  from public.participant_biometric_exemptions as x
  where x.id = p_exemption_id;

  if not found then
    raise exception 'Biometric exemption request was not found';
  end if;

  if coalesce(private.can_access_state(v_state_id), false) is not true then
    raise exception 'You are not authorized to review this exemption'
      using errcode = '42501';
  end if;

  perform 1
  from public.participants as p
  where p.id = v_participant_id
    and p.state_id = v_state_id
    and p.deleted_at is null
  for update;

  if not found then
    raise exception 'Participant was not found or is archived';
  end if;

  -- Recheck and lock the request after obtaining the participant lock.

  perform 1
  from public.participant_biometric_exemptions as x
  where x.id = p_exemption_id
    and x.participant_id = v_participant_id
    and x.state_id = v_state_id
    and x.status = 'PENDING'
  for update;

  if not found then
    raise exception 'Only pending exemption requests can be reviewed';
  end if;

  update public.participant_biometric_exemptions
  set
    status = v_decision,
    reviewed_by = v_user_id,
    reviewed_at = clock_timestamp(),
    review_remarks = v_remarks,
    updated_at = clock_timestamp()
  where id = p_exemption_id;

  if v_decision = 'APPROVED' then
    v_biometric_status := 'EXEMPTED';
  else
    -- A rejected request returns biometric status to the actual
    -- current enrollment state, not to an assumed default.

    select e.id
      into v_enrollment_id
    from public.participant_biometric_enrollments as e
    where e.participant_id = v_participant_id
      and e.state_id = v_state_id
      and e.archived_at is null
    limit 1;

    if v_enrollment_id is not null then
      select count(distinct c.thumb_position)::integer
        into v_captured_thumbs
      from public.participant_biometric_captures as c
      where c.enrollment_id = v_enrollment_id
        and c.state_id = v_state_id
        and c.capture_status = 'CAPTURED'
        and c.is_current = true
        and c.archived_at is null;
    else
      v_captured_thumbs := 0;
    end if;

    v_biometric_status :=
      case
        when v_captured_thumbs >= 2 then 'ENROLLED'
        when v_captured_thumbs = 1 then 'PARTIALLY_ENROLLED'
        else 'NOT_ENROLLED'
      end;
  end if;

  update public.participants
  set
    biometric_status = v_biometric_status,
    updated_by = v_user_id,
    updated_at = clock_timestamp()
  where id = v_participant_id
    and state_id = v_state_id;

  return query
    select
      p_exemption_id,
      v_decision,
      v_biometric_status;
end;
$function$;


-- =====================================================
-- RPC PERMISSIONS
-- =====================================================

revoke all on function
  public.request_participant_biometric_exemption(uuid, text, text, uuid)
from public, anon, authenticated;

revoke all on function
  public.review_participant_biometric_exemption(uuid, text, text)
from public, anon, authenticated;

grant execute on function
  public.request_participant_biometric_exemption(uuid, text, text, uuid)
to authenticated;

grant execute on function
  public.review_participant_biometric_exemption(uuid, text, text)
to authenticated;

commit;
