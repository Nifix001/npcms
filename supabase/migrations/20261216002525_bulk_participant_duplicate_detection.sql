
begin;

-- =====================================================
-- NPCMS BULK PARTICIPANT DUPLICATE DETECTION
-- =====================================================

-- -----------------------------------------------------
-- 1. Supporting index for possible identity matches
-- -----------------------------------------------------

create index if not exists
  participants_bulk_identity_match_idx
on public.participants (
  edition_id,
  state_id,
  school_id,
  date_of_birth,
  lower(
    regexp_replace(
      btrim(surname),
      '[[:space:]]+',
      ' ',
      'g'
    )
  ),
  lower(
    regexp_replace(
      btrim(first_name),
      '[[:space:]]+',
      ' ',
      'g'
    )
  )
)
where deleted_at is null;


-- -----------------------------------------------------
-- 2. Protected duplicate lookup
-- -----------------------------------------------------

create or replace function
public.check_bulk_participant_duplicates(
  p_state_id uuid,
  p_edition_id uuid,
  p_candidates jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$

declare
  v_candidate record;

  v_candidate_count integer;

  v_hash_key text;

  v_hash_secret_id uuid;

  v_lookup_hash bytea;

  v_admission_exists boolean;

  v_nin_exists boolean;

  v_identity_exists boolean;

  v_candidate_ids integer[] :=
    array[]::integer[];

  v_results jsonb := '[]'::jsonb;

begin

  -- ---------------------------------------------------
  -- Authentication and authorization
  -- ---------------------------------------------------

  if auth.uid() is null
    or not private.can_manage_bulk_jobs(
      p_state_id
    )
  then
    raise exception
      'Unauthorized duplicate validation.'
      using errcode = '42501';
  end if;


  -- ---------------------------------------------------
  -- Validate championship edition
  -- ---------------------------------------------------

  perform 1
  from public.championship_editions
  where id = p_edition_id
    and is_current = true
    and status = 'REGISTRATION_OPEN'
    and (
      registration_opens_at is null
      or registration_opens_at <= now()
    )
    and (
      registration_closes_at is null
      or registration_closes_at > now()
    );

  if not found then
    raise exception
      'Registration is not currently open.'
      using errcode = '55000';
  end if;


  -- ---------------------------------------------------
  -- Validate candidate batch
  -- ---------------------------------------------------

  if p_candidates is null
    or jsonb_typeof(p_candidates) <> 'array'
  then
    raise exception
      'Invalid duplicate validation payload.'
      using errcode = '22023';
  end if;

  v_candidate_count :=
    jsonb_array_length(p_candidates);

  if v_candidate_count < 1
    or v_candidate_count > 200
  then
    raise exception
      'A duplicate validation batch must contain between 1 and 200 candidates.'
      using errcode = '22023';
  end if;

  if pg_column_size(p_candidates) > 524288 then
    raise exception
      'Duplicate validation payload is too large.'
      using errcode = '22023';
  end if;


  -- ---------------------------------------------------
  -- Load existing HMAC configuration when required
  -- ---------------------------------------------------

  if exists (
    select 1
    from jsonb_array_elements(
      p_candidates
    ) as candidate(value)
    where nullif(
      btrim(candidate.value->>'nin'),
      ''
    ) is not null
  )
  then

    select
      id,
      decrypted_secret
    into
      v_hash_secret_id,
      v_hash_key
    from vault.decrypted_secrets
    where name = 'npcms_nin_hash_key'
    limit 1;

    if v_hash_key is null
      or v_hash_secret_id is null
    then
      raise exception
        'Protected identity validation is unavailable.'
        using errcode = '55000';
    end if;

    -- Do not silently ignore identity records created
    -- under another hash secret configuration.

    if exists (
      select 1
      from private.participant_identity
      where hash_secret_id
        is distinct from v_hash_secret_id
    )
    then
      raise exception
        'Protected identity configuration requires review.'
        using errcode = '55000';
    end if;

  end if;


  -- ---------------------------------------------------
  -- Process candidate records
  -- ---------------------------------------------------

  for v_candidate in

    select *
    from jsonb_to_recordset(
      p_candidates
    ) as candidate(
      "candidateId" integer,
      "schoolId" uuid,
      "admissionNumber" text,
      surname text,
      "firstName" text,
      "dateOfBirth" date,
      nin text
    )

  loop

    -- Validate internal candidate identifier.

    if v_candidate."candidateId" is null
      or v_candidate."candidateId" < 1
      or v_candidate."candidateId" > 2000
      or v_candidate."candidateId" =
        any(v_candidate_ids)
    then
      raise exception
        'Invalid candidate identifier.'
        using errcode = '22023';
    end if;

    v_candidate_ids :=
      array_append(
        v_candidate_ids,
        v_candidate."candidateId"
      );


    -- Validate candidate information.

    if v_candidate."schoolId" is null

      or v_candidate."admissionNumber" is null

      or char_length(
        btrim(v_candidate."admissionNumber")
      ) not between 1 and 100

      or v_candidate.surname is null

      or char_length(
        btrim(v_candidate.surname)
      ) not between 2 and 100

      or v_candidate."firstName" is null

      or char_length(
        btrim(v_candidate."firstName")
      ) not between 2 and 100

      or v_candidate."dateOfBirth" is null

      or v_candidate."dateOfBirth"
        < date '1900-01-01'

      or v_candidate."dateOfBirth"
        >= current_date

    then
      raise exception
        'Invalid candidate information.'
        using errcode = '22023';
    end if;


    -- Confirm the school belongs to the selected state.

    perform 1
    from public.schools
    where id = v_candidate."schoolId"
      and state_id = p_state_id
      and deleted_at is null;

    if not found then
      raise exception
        'Invalid school reference.'
        using errcode = '22023';
    end if;


    -- -------------------------------------------------
    -- Admission number duplicate detection
    -- -------------------------------------------------

    select exists (
      select 1
      from public.participants p
      where p.edition_id = p_edition_id
        and p.state_id = p_state_id
        and p.school_id =
          v_candidate."schoolId"
        and p.deleted_at is null
        and lower(
          btrim(p.admission_number)
        ) = lower(
          btrim(
            v_candidate."admissionNumber"
          )
        )
    )
    into v_admission_exists;


    -- -------------------------------------------------
    -- Possible participant identity match
    -- -------------------------------------------------

    select exists (
      select 1
      from public.participants p
      where p.edition_id = p_edition_id
        and p.state_id = p_state_id
        and p.school_id =
          v_candidate."schoolId"
        and p.deleted_at is null

        and p.date_of_birth =
          v_candidate."dateOfBirth"

        and lower(
          regexp_replace(
            btrim(p.surname),
            '[[:space:]]+',
            ' ',
            'g'
          )
        ) = lower(
          regexp_replace(
            btrim(v_candidate.surname),
            '[[:space:]]+',
            ' ',
            'g'
          )
        )

        and lower(
          regexp_replace(
            btrim(p.first_name),
            '[[:space:]]+',
            ' ',
            'g'
          )
        ) = lower(
          regexp_replace(
            btrim(v_candidate."firstName"),
            '[[:space:]]+',
            ' ',
            'g'
          )
        )
    )
    into v_identity_exists;


    -- -------------------------------------------------
    -- Protected NIN duplicate detection
    -- -------------------------------------------------

    v_nin_exists := false;

    v_lookup_hash := null;

    if nullif(
      btrim(v_candidate.nin),
      ''
    ) is not null
    then

      if btrim(v_candidate.nin)
        !~ '^[0-9]{11}$'
      then
        raise exception
          'Invalid identity information.'
          using errcode = '22023';
      end if;

      -- Use the same HMAC implementation as
      -- private.store_participant_nin().

      v_lookup_hash :=
        extensions.hmac(
          convert_to(
            btrim(v_candidate.nin),
            'UTF8'
          ),
          convert_to(
            v_hash_key,
            'UTF8'
          ),
          'sha256'
        );

      -- Restrict preview to the selected state.
      -- Include previous editions and archived records
      -- because the existing NIN constraint is global.

      select exists (
        select 1
        from private.participant_identity pi
        join public.participants p
          on p.id = pi.participant_id
        where pi.nin_lookup_hash =
          v_lookup_hash
          and p.state_id = p_state_id
      )
      into v_nin_exists;

    end if;


    -- -------------------------------------------------
    -- Return sanitized duplicate indicators
    -- -------------------------------------------------

    v_results :=
      v_results ||
      jsonb_build_array(
        jsonb_build_object(
          'candidateId',
          v_candidate."candidateId",

          'admissionNumberExists',
          v_admission_exists,

          'ninExists',
          v_nin_exists,

          'possibleIdentityMatch',
          v_identity_exists
        )
      );

  end loop;

  return v_results;

end;

$function$;


-- -----------------------------------------------------
-- 3. Restrict RPC execution
-- -----------------------------------------------------

revoke all on function
public.check_bulk_participant_duplicates(
  uuid,
  uuid,
  jsonb
)
from public, anon, authenticated;

grant execute on function
public.check_bulk_participant_duplicates(
  uuid,
  uuid,
  jsonb
)
to authenticated;

comment on function
public.check_bulk_participant_duplicates(
  uuid,
  uuid,
  jsonb
)
is
'Authorized state-scoped bulk duplicate validation. Returns candidate identifiers and boolean duplicate indicators only. Global NIN uniqueness remains enforced during participant registration.';

commit;
