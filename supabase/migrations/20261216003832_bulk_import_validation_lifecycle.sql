
begin;

-- =====================================================
-- NPCMS BULK IMPORT VALIDATION LIFECYCLE
-- =====================================================


-- =====================================================
-- 1. EXTEND IMPORT JOBS
-- =====================================================

alter table public.import_jobs
  add column validation_run_id uuid,

  add column validation_started_at timestamptz,

  add column validation_completed_at timestamptz,

  add column validation_summary jsonb,

  add column validation_input_hash text;


alter table public.import_jobs
  add constraint import_jobs_validation_summary_check
  check (
    validation_summary is null
    or jsonb_typeof(validation_summary) = 'object'
  );


alter table public.import_jobs
  add constraint import_jobs_validation_hash_check
  check (
    validation_input_hash is null
    or validation_input_hash ~ '^[a-f0-9]{64}$'
  );


-- =====================================================
-- 2. EXTEND IMPORT JOB ROWS
-- =====================================================

alter table public.import_job_rows
  add column participant_reference text,

  add column requires_manual_review boolean
    not null default false;


alter table public.import_job_rows
  add constraint import_rows_reference_length_check
  check (
    participant_reference is null
    or char_length(participant_reference)
      between 1 and 64
  );


alter table public.import_job_rows
  add constraint import_rows_passport_filename_length_check
  check (
    passport_filename is null
    or char_length(passport_filename)
      between 1 and 255
  );


create index if not exists
  import_rows_manual_review_idx
on public.import_job_rows (
  import_job_id,
  requires_manual_review
)
where requires_manual_review = true;


-- =====================================================
-- 3. BEGIN VALIDATION
-- =====================================================

create or replace function
public.begin_import_validation(
  p_job_id uuid,
  p_total_rows integer,
  p_input_hash text
)
returns public.import_jobs
language plpgsql
security definer
set search_path = ''
as $function$

declare
  v_job public.import_jobs;

begin

  if auth.uid() is null then
    raise exception
      'Authentication required.'
      using errcode = '42501';
  end if;


  if p_total_rows is null
    or p_total_rows < 1
    or p_total_rows > 2000
  then
    raise exception
      'Invalid participant row count.'
      using errcode = '22023';
  end if;


  if p_input_hash is null
    or p_input_hash !~ '^[a-f0-9]{64}$'
  then
    raise exception
      'Invalid validation input identifier.'
      using errcode = '22023';
  end if;


  select *
  into v_job
  from public.import_jobs
  where id = p_job_id
    and created_by = auth.uid()
    and private.can_manage_bulk_jobs(
      state_id
    )
  for update;


  if not found then
    raise exception
      'Import job unavailable.'
      using errcode = '42501';
  end if;


  if v_job.status not in (
    'DRAFT',
    'READY'
  )
  then
    raise exception
      'This import job cannot begin validation.'
      using errcode = '55000';
  end if;


  -- Confirm registration is still open.

  perform 1
  from public.championship_editions
  where id = v_job.edition_id
    and is_current = true
    and status = 'REGISTRATION_OPEN'
    and (
      registration_opens_at is null
      or registration_opens_at <= now()
    )
    and (
      registration_closes_at is null
      or registration_closes_at > now()
    )
  for share;


  if not found then
    raise exception
      'Registration is closed.'
      using errcode = '55000';
  end if;


  -- Remove previous preview results.
  -- Registered rows must never be deleted here.

  if exists (
    select 1
    from public.import_job_rows
    where import_job_id = p_job_id
      and participant_id is not null
  )
  then
    raise exception
      'This job contains registered participants.'
      using errcode = '55000';
  end if;


  delete from public.import_job_rows
  where import_job_id = p_job_id;


  update public.import_jobs
  set
    status = 'VALIDATING',

    total_rows = p_total_rows,

    validation_run_id =
      gen_random_uuid(),

    validation_started_at = now(),

    validation_completed_at = null,

    validation_summary = null,

    validation_input_hash =
      p_input_hash,

    error_message = null

  where id = p_job_id

  returning *
  into v_job;


  return v_job;

end;

$function$;


-- =====================================================
-- 4. SAVE VALIDATION ROWS
-- =====================================================

create or replace function
public.save_import_validation_rows(
  p_job_id uuid,
  p_validation_run_id uuid,
  p_rows jsonb
)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$

declare
  v_job public.import_jobs;

  v_row record;

  v_issue jsonb;

  v_saved_count integer := 0;

  v_existing_count integer;

  v_seen_rows integer[] :=
    array[]::integer[];

begin

  if auth.uid() is null then
    raise exception
      'Authentication required.'
      using errcode = '42501';
  end if;


  if p_rows is null
    or jsonb_typeof(p_rows) <> 'array'
  then
    raise exception
      'Invalid validation rows.'
      using errcode = '22023';
  end if;


  if jsonb_array_length(p_rows)
    not between 1 and 200
  then
    raise exception
      'Invalid validation batch size.'
      using errcode = '22023';
  end if;


  if octet_length(p_rows::text) > 1048576
  then
    raise exception
      'Validation batch is too large.'
      using errcode = '22023';
  end if;


  select *
  into v_job
  from public.import_jobs
  where id = p_job_id
    and created_by = auth.uid()
    and private.can_manage_bulk_jobs(
      state_id
    )
  for update;


  if not found then
    raise exception
      'Import job unavailable.'
      using errcode = '42501';
  end if;


  if v_job.status <> 'VALIDATING'

    or p_validation_run_id is null

    or v_job.validation_run_id
      is distinct from p_validation_run_id

  then
    raise exception
      'Validation session is no longer active.'
      using errcode = '55000';
  end if;


  for v_row in

    select *
    from jsonb_to_recordset(p_rows)
      as item(
        "rowNumber" integer,
        "participantRef" text,
        "passportFilename" text,
        status text,
        "requiresManualReview" boolean,
        issues jsonb
      )

  loop

    -- Validate source row number.

    if v_row."rowNumber" is null

      or v_row."rowNumber" < 2

      or v_row."rowNumber" > 1048576

      or v_row."rowNumber" =
        any(v_seen_rows)

    then
      raise exception
        'Invalid or repeated row number.'
        using errcode = '22023';
    end if;


    v_seen_rows := array_append(
      v_seen_rows,
      v_row."rowNumber"
    );


    -- Only validation statuses are accepted.

    if v_row.status is null

      or v_row.status not in (
        'VALID',
        'INVALID',
        'DUPLICATE'
      )

    then
      raise exception
        'Invalid validation row status.'
        using errcode = '22023';
    end if;


    if v_row."requiresManualReview" is null
    then
      raise exception
        'Missing review status.'
        using errcode = '22023';
    end if;


    -- Validate optional participant reference.

    if v_row."participantRef" is not null

      and v_row."participantRef"
        !~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$'

    then
      raise exception
        'Invalid participant reference.'
        using errcode = '22023';
    end if;


    if v_row.status = 'VALID'

      and v_row."participantRef" is null

    then
      raise exception
        'Valid rows require a participant reference.'
        using errcode = '22023';
    end if;


    -- Validate optional passport filename.

    if v_row."passportFilename" is not null
    then

      if char_length(
        v_row."passportFilename"
      ) not between 1 and 255

        or v_row."passportFilename"
          ~ '[<>:"/\\|?*[:cntrl:]]'

        or left(
          v_row."passportFilename",
          1
        ) = '.'

        or v_row."passportFilename"
          !~* '\.(jpg|jpeg|png|webp)$'

      then
        raise exception
          'Invalid passport filename.'
          using errcode = '22023';
      end if;

    end if;


    -- Persist only structured issue codes.
    -- Never accept arbitrary validation messages.

    if v_row.issues is null
      or jsonb_typeof(v_row.issues) <> 'array'
    then
      raise exception
        'Invalid validation issues.'
        using errcode = '22023';
    end if;


    if jsonb_array_length(v_row.issues) > 100
    then
      raise exception
        'Too many validation issues.'
        using errcode = '22023';
    end if;


    for v_issue in

      select value
      from jsonb_array_elements(
        v_row.issues
      )

    loop

      if jsonb_typeof(v_issue) <> 'object'

        or not (
          v_issue ? 'code'
          and v_issue ? 'severity'
        )

        or (
          v_issue - 'code' - 'severity'
        ) <> '{}'::jsonb

        or jsonb_typeof(
          v_issue->'code'
        ) <> 'string'

        or jsonb_typeof(
          v_issue->'severity'
        ) <> 'string'

        or v_issue->>'code'
          !~ '^[A-Z][A-Z0-9_]{1,79}$'

        or v_issue->>'severity'
          not in ('ERROR', 'WARNING')

      then
        raise exception
          'Invalid validation issue structure.'
          using errcode = '22023';
      end if;

    end loop;


    -- A valid row cannot contain errors.

    if v_row.status = 'VALID'

      and exists (
        select 1
        from jsonb_array_elements(
          v_row.issues
        ) as issue(value)
        where issue.value->>'severity'
          = 'ERROR'
      )

    then
      raise exception
        'Valid rows cannot contain blocking errors.'
        using errcode = '22023';
    end if;


    -- Invalid and duplicate rows require errors.

    if v_row.status in (
      'INVALID',
      'DUPLICATE'
    )

      and not exists (
        select 1
        from jsonb_array_elements(
          v_row.issues
        ) as issue(value)
        where issue.value->>'severity'
          = 'ERROR'
      )

    then
      raise exception
        'Rejected rows require validation errors.'
        using errcode = '22023';
    end if;


    -- Known review warnings cannot be ignored.

    if exists (
      select 1
      from jsonb_array_elements(
        v_row.issues
      ) as issue(value)
      where issue.value->>'code' in (
        'POSSIBLE_DUPLICATE_PARTICIPANT',
        'AGE_ELIGIBILITY_UNCONFIRMED'
      )
    )

    and not v_row."requiresManualReview"

    then
      raise exception
        'Unresolved review requirements.'
        using errcode = '22023';
    end if;


    -- Save the row.
    -- Retrying the same batch is idempotent.

    insert into public.import_job_rows (
      import_job_id,
      state_id,
      edition_id,
      row_number,
      participant_reference,
      passport_filename,
      status,
      requires_manual_review,
      validation_errors
    )

    values (
      v_job.id,
      v_job.state_id,
      v_job.edition_id,
      v_row."rowNumber",
      v_row."participantRef",
      v_row."passportFilename",
      v_row.status::public.import_row_status,
      v_row."requiresManualReview",
      v_row.issues
    )

    on conflict (
      import_job_id,
      row_number
    )

    do update set

      participant_reference =
        excluded.participant_reference,

      passport_filename =
        excluded.passport_filename,

      status =
        excluded.status,

      requires_manual_review =
        excluded.requires_manual_review,

      validation_errors =
        excluded.validation_errors;


    v_saved_count :=
      v_saved_count + 1;

  end loop;


  -- Prevent oversized jobs across multiple batches.

  select count(*)
  into v_existing_count
  from public.import_job_rows
  where import_job_id = p_job_id;


  if v_existing_count > v_job.total_rows
  then
    raise exception
      'Validation row limit exceeded.'
      using errcode = '22023';
  end if;


  return v_saved_count;

end;

$function$;


-- =====================================================
-- 5. COMPLETE VALIDATION
-- =====================================================

create or replace function
public.complete_import_validation(
  p_job_id uuid,
  p_validation_run_id uuid
)
returns public.import_jobs
language plpgsql
security definer
set search_path = ''
as $function$

declare
  v_job public.import_jobs;

  v_total integer;

  v_valid integer;

  v_invalid integer;

  v_duplicate integer;

  v_review integer;

  v_ready integer;

  v_summary jsonb;

begin

  if auth.uid() is null then
    raise exception
      'Authentication required.'
      using errcode = '42501';
  end if;


  select *
  into v_job
  from public.import_jobs
  where id = p_job_id
    and created_by = auth.uid()
    and private.can_manage_bulk_jobs(
      state_id
    )
  for update;


  if not found then
    raise exception
      'Import job unavailable.'
      using errcode = '42501';
  end if;


  if v_job.status <> 'VALIDATING'

    or p_validation_run_id is null

    or v_job.validation_run_id
      is distinct from p_validation_run_id

  then
    raise exception
      'Validation session is no longer active.'
      using errcode = '55000';
  end if;


  -- Calculate summary from persisted rows.
  -- Do not trust client-supplied totals.

  select

    count(*),

    count(*) filter (
      where status = 'VALID'
    ),

    count(*) filter (
      where status = 'INVALID'
    ),

    count(*) filter (
      where status = 'DUPLICATE'
    ),

    count(*) filter (
      where status = 'VALID'
        and requires_manual_review = true
    ),

    count(*) filter (
      where status = 'VALID'
        and requires_manual_review = false
    )

  into

    v_total,

    v_valid,

    v_invalid,

    v_duplicate,

    v_review,

    v_ready

  from public.import_job_rows

  where import_job_id = p_job_id;


  if v_total <> v_job.total_rows
  then
    raise exception
      'Validation results are incomplete.'
      using errcode = '55000';
  end if;


  if v_total <>
    v_valid + v_invalid + v_duplicate
  then
    raise exception
      'Unexpected validation row statuses.'
      using errcode = '55000';
  end if;


  v_summary := jsonb_build_object(

    'totalParticipants',
    v_total,

    'validParticipants',
    v_valid,

    'invalidParticipants',
    v_invalid,

    'duplicateParticipants',
    v_duplicate,

    'participantsRequiringReview',
    v_review,

    'readyParticipants',
    v_ready,

    'canProceedToRegistration',
    v_ready > 0

  );


  update public.import_jobs

  set

    status = case

      when v_ready > 0

      then 'READY'::public.bulk_job_status

      else 'FAILED'::public.bulk_job_status

    end,

    validation_completed_at = now(),

    validation_summary = v_summary,

    error_message = case

      when v_ready = 0

      then 'No eligible participant records.'

      else null

    end

  where id = p_job_id

  returning *
  into v_job;


  return v_job;

end;

$function$;


-- =====================================================
-- 6. FAIL VALIDATION
-- =====================================================

create or replace function
public.fail_import_validation(
  p_job_id uuid,
  p_validation_run_id uuid,
  p_reason_code text
)
returns public.import_jobs
language plpgsql
security definer
set search_path = ''
as $function$

declare
  v_job public.import_jobs;

  v_message text;

begin

  if auth.uid() is null then
    raise exception
      'Authentication required.'
      using errcode = '42501';
  end if;


  select *
  into v_job
  from public.import_jobs
  where id = p_job_id
    and created_by = auth.uid()
    and private.can_manage_bulk_jobs(
      state_id
    )
  for update;


  if not found then
    raise exception
      'Import job unavailable.'
      using errcode = '42501';
  end if;


  if v_job.status <> 'VALIDATING'

    or p_validation_run_id is null

    or v_job.validation_run_id
      is distinct from p_validation_run_id

  then
    raise exception
      'Validation session is no longer active.'
      using errcode = '55000';
  end if;


  -- Never store arbitrary error messages.

  v_message := case p_reason_code

    when 'REFERENCE_RESOLUTION_FAILED'
      then 'Unable to resolve registration references.'

    when 'DUPLICATE_CHECK_FAILED'
      then 'Unable to complete duplicate validation.'

    when 'PERSISTENCE_FAILED'
      then 'Unable to save validation results.'

    when 'VALIDATION_FAILED'
      then 'Participant validation could not complete.'

    when 'SESSION_EXPIRED'
      then 'The validation session expired.'

    else null

  end;


  if v_message is null then
    raise exception
      'Unsupported validation failure reason.'
      using errcode = '22023';
  end if;


  update public.import_jobs

  set

    status = 'FAILED',

    validation_completed_at = now(),

    validation_summary = null,

    error_message = v_message

  where id = p_job_id

  returning *
  into v_job;


  return v_job;

end;

$function$;


-- =====================================================
-- 7. RESTRICT FUNCTION EXECUTION
-- =====================================================

revoke all on function
public.begin_import_validation(
  uuid,
  integer,
  text
)
from public, anon, authenticated;


revoke all on function
public.save_import_validation_rows(
  uuid,
  uuid,
  jsonb
)
from public, anon, authenticated;


revoke all on function
public.complete_import_validation(
  uuid,
  uuid
)
from public, anon, authenticated;


revoke all on function
public.fail_import_validation(
  uuid,
  uuid,
  text
)
from public, anon, authenticated;


grant execute on function
public.begin_import_validation(
  uuid,
  integer,
  text
)
to authenticated;


grant execute on function
public.save_import_validation_rows(
  uuid,
  uuid,
  jsonb
)
to authenticated;


grant execute on function
public.complete_import_validation(
  uuid,
  uuid
)
to authenticated;


grant execute on function
public.fail_import_validation(
  uuid,
  uuid,
  text
)
to authenticated;


comment on column
public.import_jobs.validation_summary
is
'Advisory validation preview summary. Not authorization to register participants.';


comment on column
public.import_jobs.validation_input_hash
is
'Validation input fingerprint for consistency checks. Not proof of trusted validation.';


commit;
