begin;

-- =====================================================
-- EDITION-SPECIFIC ELIGIBILITY CONFIGURATION
-- =====================================================

alter table public.championship_editions
    add column eligibility_min_age integer,
    add column eligibility_max_age integer,
    add column eligibility_reference_date date,
    add column eligibility_version integer not null default 1;

alter table public.championship_editions
    add constraint valid_eligibility_version
        check (eligibility_version >= 1),

    add constraint valid_eligibility_age_range
        check (
            (
                eligibility_min_age is null
                and eligibility_max_age is null
                and eligibility_reference_date is null
            )
            or
            (
                eligibility_min_age is not null
                and eligibility_max_age is not null
                and eligibility_reference_date is not null
                and eligibility_min_age between 0 and 100
                and eligibility_max_age between 0 and 100
                and eligibility_min_age <= eligibility_max_age
                and isfinite(eligibility_reference_date)
            )
        );


-- =====================================================
-- IMMUTABLE CONFIGURATION HISTORY
-- =====================================================

create table private.edition_eligibility_history (
    id uuid primary key default gen_random_uuid(),

    request_id uuid not null unique,

    edition_id uuid not null
        references public.championship_editions(id),

    previous_version integer not null,

    new_version integer not null,

    previous_value jsonb not null,

    new_value jsonb not null,

    changed_by uuid not null,

    changed_at timestamptz not null
        default clock_timestamp(),

    constraint valid_eligibility_history_version
        check (
            new_version = previous_version + 1
        ),

    unique (edition_id, new_version)
);

alter table private.edition_eligibility_history
    enable row level security;

revoke all
on private.edition_eligibility_history
from public, anon, authenticated, service_role;


create function private.prevent_eligibility_history_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    raise exception
        'Eligibility configuration history is immutable'
        using errcode = '42501';
end;
$$;

create trigger prevent_eligibility_history_mutation
before update or delete or truncate
on private.edition_eligibility_history
for each statement
execute function private.prevent_eligibility_history_mutation();


-- =====================================================
-- AUDIT EVENT REGISTRATION
-- =====================================================

insert into private.audit_event_definitions (
    action,
    module,
    resource_type,
    requires_state,
    requires_resource,
    allow_system_actor,
    allowed_outcomes,
    minimum_severity
)
values (
    'EDITION_ELIGIBILITY_UPDATED',
    'SETTINGS',
    'championship_edition',
    false,
    true,
    false,
    array['SUCCESS'::public.audit_outcome],
    'WARNING'
);


-- =====================================================
-- REUSABLE AGE ELIGIBILITY VALIDATION
-- =====================================================

create function private.assert_participant_age_eligibility(
    p_edition_id uuid,
    p_date_of_birth date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_edition public.championship_editions%rowtype;

    v_age integer;
begin
    select *
    into v_edition
    from public.championship_editions
    where id = p_edition_id
    for share;

    if not found then
        raise exception 'Invalid championship edition'
            using errcode = '22023';
    end if;

    if p_date_of_birth is null
        or not isfinite(p_date_of_birth)
        or p_date_of_birth >= (
            now() at time zone 'Africa/Lagos'
        )::date
    then
        raise exception 'Invalid participant date of birth'
            using errcode = '22023';
    end if;

    -- Null configuration means no age restriction.
    if v_edition.eligibility_min_age is null then
        return;
    end if;

    if p_date_of_birth >
        v_edition.eligibility_reference_date
    then
        raise exception
            'Date of birth is after the eligibility reference date'
            using errcode = '22023';
    end if;

    v_age := extract(
        year from age(
            v_edition.eligibility_reference_date::timestamp,
            p_date_of_birth::timestamp
        )
    )::integer;

    if v_age < v_edition.eligibility_min_age
        or v_age > v_edition.eligibility_max_age
    then
        raise exception
            'Participant does not meet the championship age requirements'
            using errcode = '22023';
    end if;
end;
$$;


-- =====================================================
-- SCHOOL ELIGIBILITY VALIDATION
-- =====================================================

create function private.assert_participant_school_eligibility(
    p_school_id uuid,
    p_state_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
    perform 1
    from public.schools
    where id = p_school_id
      and state_id = p_state_id
      and deleted_at is null
    for share;

    if not found then
        raise exception
            'Participant must belong to an active school in the assigned state'
            using errcode = '22023';
    end if;
end;
$$;


-- =====================================================
-- PARTICIPANT REGISTRATION AND UPDATE ENFORCEMENT
-- =====================================================

create function private.enforce_participant_eligibility()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if tg_op = 'INSERT' then

        perform private.assert_participant_age_eligibility(
            new.edition_id,
            new.date_of_birth
        );

        perform private.assert_participant_school_eligibility(
            new.school_id,
            new.state_id
        );

        return new;

    end if;

    if new.edition_id is distinct from old.edition_id then
        raise exception
            'Participant championship edition cannot be reassigned'
            using errcode = '42501';
    end if;

    if new.date_of_birth is distinct from old.date_of_birth then

        perform private.assert_participant_age_eligibility(
            new.edition_id,
            new.date_of_birth
        );

    end if;

    if new.school_id is distinct from old.school_id
        or new.state_id is distinct from old.state_id
    then

        perform private.assert_participant_school_eligibility(
            new.school_id,
            new.state_id
        );

    end if;

    return new;
end;
$$;

create trigger npcms_enforce_participant_eligibility
before insert or update of
    edition_id,
    date_of_birth,
    school_id,
    state_id
on public.participants
for each row
execute function private.enforce_participant_eligibility();


-- =====================================================
-- DOCUMENT COMPLIANCE
-- =====================================================

create function private.has_ready_participant_document(
    p_participant_id uuid,
    p_state_id uuid,
    p_document_type text,
    p_bucket_id text,
    p_document_id uuid default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.participant_documents d
        where d.participant_id = p_participant_id
          and d.state_id = p_state_id
          and d.document_type = p_document_type
          and d.bucket_id = p_bucket_id
          and d.upload_status = 'READY'
          and d.is_current = true
          and d.storage_deleted_at is null
          and (
              p_document_id is null
              or d.id = p_document_id
          )
          and exists (
              select 1
              from storage.objects o
              where o.bucket_id = d.bucket_id
                and o.name = d.object_path
          )
    );
$$;


-- =====================================================
-- VERIFICATION READINESS EVALUATION
-- =====================================================

create function private.evaluate_participant_readiness(
    p_participant_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_participant public.participants%rowtype;

    v_edition public.championship_editions%rowtype;

    v_age_valid boolean := false;
    v_school_valid boolean := false;
    v_photo_ready boolean := false;
    v_form_ready boolean := false;
    v_hardware_ready boolean := false;
    v_exemption_ready boolean := false;
    v_sports_ready boolean := false;

    v_age integer;
begin
    select *
    into v_participant
    from public.participants
    where id = p_participant_id;

    if not found then
        raise exception 'Participant not found'
            using errcode = 'P0002';
    end if;

    select *
    into strict v_edition
    from public.championship_editions
    where id = v_participant.edition_id;

    -- Age eligibility.

    if v_participant.date_of_birth is not null
        and isfinite(v_participant.date_of_birth)
        and v_participant.date_of_birth < (
            now() at time zone 'Africa/Lagos'
        )::date
    then
        if v_edition.eligibility_min_age is null then
            v_age_valid := true;

        elsif v_participant.date_of_birth <=
            v_edition.eligibility_reference_date
        then

            v_age := extract(
                year from age(
                    v_edition.eligibility_reference_date::timestamp,
                    v_participant.date_of_birth::timestamp
                )
            )::integer;

            v_age_valid := v_age between
                v_edition.eligibility_min_age
                and v_edition.eligibility_max_age;

        end if;
    end if;


    -- Active school.

    select exists (
        select 1
        from public.schools s
        where s.id = v_participant.school_id
          and s.state_id = v_participant.state_id
          and s.deleted_at is null
    )
    into v_school_valid;


    -- Mandatory documents.

    v_photo_ready :=
        private.has_ready_participant_document(
            v_participant.id,
            v_participant.state_id,
            'PASSPORT_PHOTO',
            'participant-photos'
        );

    v_form_ready :=
        private.has_ready_participant_document(
            v_participant.id,
            v_participant.state_id,
            'SIGNED_REGISTRATION_FORM',
            'participant-documents'
        );


    -- Both successful hardware captures must belong
    -- to the same active enrolment.

    select exists (
        select 1
        from public.participant_biometric_enrollments e
        join public.participant_biometric_captures c
          on c.enrollment_id = e.id
         and c.state_id = e.state_id
        where e.participant_id = v_participant.id
          and e.state_id = v_participant.state_id
          and e.archived_at is null
          and c.archived_at is null
          and c.is_current = true
          and c.capture_status = 'CAPTURED'
          and c.capture_source = 'HARDWARE'
          and c.thumb_position in ('LEFT', 'RIGHT')
        group by e.id
        having count(distinct c.thumb_position) = 2
    )
    into v_hardware_ready;

    v_hardware_ready :=
        v_hardware_ready
        and v_participant.biometric_status = 'ENROLLED';


    -- Approved exemption with its exact evidence document.

    select exists (
        select 1
        from public.participant_biometric_exemptions x
        where x.participant_id = v_participant.id
          and x.state_id = v_participant.state_id
          and x.status = 'APPROVED'
          and x.reviewed_by is not null
          and x.reviewed_at is not null
          and private.has_ready_participant_document(
              v_participant.id,
              v_participant.state_id,
              'BIOMETRIC_EXEMPTION_EVIDENCE',
              'participant-exemption-evidence',
              x.evidence_document_id
          )
    )
    into v_exemption_ready;

    v_exemption_ready :=
        v_exemption_ready
        and v_participant.biometric_status = 'EXEMPTED';


    -- At least one sport registration.

    select exists (
        select 1
        from public.participant_sport_entries s
        where s.participant_id = v_participant.id
          and s.state_id = v_participant.state_id
          and s.edition_id = v_participant.edition_id
    )
    into v_sports_ready;


    return jsonb_build_object(
        'participantId', v_participant.id,

        'editionId', v_participant.edition_id,

        'eligibilityVersion',
            v_edition.eligibility_version,

        'ready',
            v_participant.deleted_at is null
            and v_age_valid
            and v_school_valid
            and v_photo_ready
            and v_form_ready
            and (
                v_hardware_ready
                or v_exemption_ready
            )
            and v_sports_ready,

        'checks', jsonb_build_object(
            'registrationActive',
                v_participant.deleted_at is null,

            'ageEligible', v_age_valid,

            'schoolEligible', v_school_valid,

            'passportPhoto', v_photo_ready,

            'signedRegistrationForm', v_form_ready,

            'biometrics',
                v_hardware_ready or v_exemption_ready,

            'sportsRegistration', v_sports_ready
        ),

        'biometricBasis',
            case
                when v_hardware_ready
                    then 'HARDWARE'
                when v_exemption_ready
                    then 'APPROVED_EXEMPTION'
                else 'INCOMPLETE'
            end
    );
end;
$$;


-- =====================================================
-- AUTHORIZED VERIFICATION READINESS RPC
-- =====================================================

create function public.get_participant_verification_readiness(
    p_participant_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_state_id uuid;
begin
    select state_id
    into v_state_id
    from public.participants
    where id = p_participant_id;

    if not found
        or private.can_access_state(v_state_id)
            is distinct from true
    then
        raise exception
            'Participant not found or access denied'
            using errcode = '42501';
    end if;

    return private.evaluate_participant_readiness(
        p_participant_id
    );
end;
$$;


-- =====================================================
-- DATABASE-LEVEL VERIFICATION ENFORCEMENT
-- =====================================================

create function private.enforce_verification_readiness()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_participant public.participants%rowtype;

    v_readiness jsonb;
begin
    select *
    into v_participant
    from public.participants
    where id = new.participant_id
    for update;

    if not found
        or v_participant.deleted_at is not null
        or new.state_id is distinct from v_participant.state_id
        or private.can_verify_state(
            v_participant.state_id
        ) is distinct from true
        or new.reviewed_by is distinct from auth.uid()
    then
        raise exception
            'Only the assigned state administrator may review this participant'
            using errcode = '42501';
    end if;

    if new.previous_status is distinct from
        v_participant.verification_status
    then
        raise exception
            'Participant verification status has changed'
            using errcode = '55000';
    end if;

    if new.decision = 'VERIFIED' then

        perform private.assert_participant_age_eligibility(
            v_participant.edition_id,
            v_participant.date_of_birth
        );

        perform private.assert_participant_school_eligibility(
            v_participant.school_id,
            v_participant.state_id
        );

        v_readiness :=
            private.evaluate_participant_readiness(
                v_participant.id
            );

        if (v_readiness->>'ready')::boolean
            is distinct from true
        then
            raise exception
                'Participant has incomplete verification requirements'
                using errcode = '55000';
        end if;

    end if;

    return new;
end;
$$;

create trigger npcms_enforce_verification_readiness
before insert
on public.participant_verification_history
for each row
execute function private.enforce_verification_readiness();


-- Prevent direct transitions into VERIFIED from
-- bypassing the readiness evaluation.

create function private.guard_verified_participant_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if tg_op = 'UPDATE' then
        if new.verification_status is not distinct from
            old.verification_status
        then
            return new;
        end if;
    end if;

    if new.verification_status = 'VERIFIED' then

        if tg_op = 'INSERT' then
            raise exception
                'Participants cannot be registered as verified'
                using errcode = '42501';
        end if;

        if private.can_verify_state(new.state_id)
            is distinct from true
            or new.verified_by is distinct from auth.uid()
            or new.verified_at is null
        then
            raise exception
                'Assigned state administrator verification required'
                using errcode = '42501';
        end if;

        perform private.assert_participant_age_eligibility(
            new.edition_id,
            new.date_of_birth
        );

        perform private.assert_participant_school_eligibility(
            new.school_id,
            new.state_id
        );

        if (
            private.evaluate_participant_readiness(new.id)
            ->>'ready'
        )::boolean is distinct from true
        then
            raise exception
                'Participant verification requirements are incomplete'
                using errcode = '55000';
        end if;

        if not exists (
            select 1
            from public.participant_verification_history h
            where h.participant_id = new.id
              and h.state_id = new.state_id
              and h.previous_status = old.verification_status
              and h.decision = 'VERIFIED'
              and h.reviewed_by = auth.uid()
              and h.reviewed_at = new.verified_at
        ) then
            raise exception
                'A matching verification decision is required'
                using errcode = '42501';
        end if;

    end if;

    return new;
end;
$$;

create trigger npcms_guard_verified_participant_status
before insert or update of verification_status
on public.participants
for each row
execute function private.guard_verified_participant_status();


-- =====================================================
-- ELIGIBILITY SETTINGS RETRIEVAL
-- =====================================================

create function public.get_edition_eligibility_settings()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
    if auth.uid() is null
        or private.current_admin_role() is null
    then
        raise exception 'Administrator access required'
            using errcode = '42501';
    end if;

    return jsonb_build_object(
        'canManage',
            private.current_admin_role() = 'SUPER_ADMIN',

        'editions',
            coalesce(
                (
                    select jsonb_agg(
                        jsonb_build_object(
                            'editionId', e.id,
                            'name', e.name,
                            'year', e.year,
                            'status', e.status,
                            'isCurrent', e.is_current,
                            'minimumAge', e.eligibility_min_age,
                            'maximumAge', e.eligibility_max_age,
                            'referenceDate',
                                e.eligibility_reference_date,
                            'version', e.eligibility_version
                        )
                        order by e.year desc
                    )
                    from public.championship_editions e
                ),
                '[]'::jsonb
            )
    );
end;
$$;


-- =====================================================
-- VERSIONED ELIGIBILITY CONFIGURATION UPDATE
-- =====================================================

create function public.update_edition_eligibility_settings(
    p_request_id uuid,
    p_edition_id uuid,
    p_expected_version integer,
    p_minimum_age integer,
    p_maximum_age integer,
    p_reference_date date
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_edition public.championship_editions%rowtype;

    v_history private.edition_eligibility_history%rowtype;

    v_previous jsonb;
    v_next jsonb;

    v_changed_fields text[];

    v_history_id uuid := gen_random_uuid();
begin
    if auth.uid() is null
        or private.current_admin_role()
            is distinct from 'SUPER_ADMIN'
    then
        raise exception
            'Only super administrators can manage eligibility settings'
            using errcode = '42501';
    end if;

    if p_request_id is null
        or p_edition_id is null
        or p_expected_version is null
        or p_expected_version < 1
    then
        raise exception 'Invalid configuration request'
            using errcode = '22023';
    end if;

    if not (
        (
            p_minimum_age is null
            and p_maximum_age is null
            and p_reference_date is null
        )
        or
        (
            p_minimum_age is not null
            and p_maximum_age is not null
            and p_reference_date is not null
            and p_minimum_age between 0 and 100
            and p_maximum_age between 0 and 100
            and p_minimum_age <= p_maximum_age
            and isfinite(p_reference_date)
        )
    ) then
        raise exception 'Invalid age eligibility configuration'
            using errcode = '22023';
    end if;

    v_next := jsonb_build_object(
        'minimumAge', p_minimum_age,
        'maximumAge', p_maximum_age,
        'referenceDate', p_reference_date
    );

    perform pg_advisory_xact_lock(
        hashtextextended(
            'npcms:eligibility:' || p_request_id::text,
            0
        )
    );

    select *
    into v_history
    from private.edition_eligibility_history
    where request_id = p_request_id;

    if found then

        if v_history.edition_id is distinct from p_edition_id
            or v_history.changed_by is distinct from auth.uid()
            or v_history.previous_version
                is distinct from p_expected_version
            or v_history.new_value is distinct from v_next
        then
            raise exception 'Conflicting request identifier'
                using errcode = '23505';
        end if;

        return public.get_edition_eligibility_settings();

    end if;

    select *
    into v_edition
    from public.championship_editions
    where id = p_edition_id
    for update;

    if not found then
        raise exception 'Championship edition not found'
            using errcode = 'P0002';
    end if;

    if v_edition.status in ('COMPLETED', 'ARCHIVED') then
        raise exception
            'Historical edition eligibility settings cannot be modified'
            using errcode = '55000';
    end if;

    if v_edition.eligibility_version
        is distinct from p_expected_version
    then
        raise exception
            'Eligibility settings have changed. Reload and try again.'
            using errcode = '55000';
    end if;

    v_previous := jsonb_build_object(
        'minimumAge', v_edition.eligibility_min_age,
        'maximumAge', v_edition.eligibility_max_age,
        'referenceDate', v_edition.eligibility_reference_date
    );

    if v_previous = v_next then
        return public.get_edition_eligibility_settings();
    end if;

    v_changed_fields := array_remove(
        array[
            case
                when v_edition.eligibility_min_age
                    is distinct from p_minimum_age
                then 'eligibility_min_age'
            end,

            case
                when v_edition.eligibility_max_age
                    is distinct from p_maximum_age
                then 'eligibility_max_age'
            end,

            case
                when v_edition.eligibility_reference_date
                    is distinct from p_reference_date
                then 'eligibility_reference_date'
            end
        ],
        null
    );

    update public.championship_editions
    set
        eligibility_min_age = p_minimum_age,
        eligibility_max_age = p_maximum_age,
        eligibility_reference_date = p_reference_date,
        eligibility_version = eligibility_version + 1
    where id = p_edition_id;

    insert into private.edition_eligibility_history (
        id,
        request_id,
        edition_id,
        previous_version,
        new_version,
        previous_value,
        new_value,
        changed_by
    )
    values (
        v_history_id,
        p_request_id,
        p_edition_id,
        p_expected_version,
        p_expected_version + 1,
        v_previous,
        v_next,
        auth.uid()
    );

    perform private.record_current_admin_audit_event(
        v_history_id,
        p_request_id,
        'SETTINGS',
        'EDITION_ELIGIBILITY_UPDATED',
        'WARNING',
        null,
        'championship_edition',
        p_edition_id,
        v_changed_fields,
        jsonb_build_object(
            'previousVersion', p_expected_version,
            'newVersion', p_expected_version + 1
        )
    );

    return public.get_edition_eligibility_settings();
end;
$$;


-- =====================================================
-- FUNCTION PERMISSIONS
-- =====================================================

revoke all on function
    private.prevent_eligibility_history_mutation()
from public, anon, authenticated, service_role;

revoke all on function
    private.assert_participant_age_eligibility(uuid, date)
from public, anon, authenticated, service_role;

revoke all on function
    private.assert_participant_school_eligibility(uuid, uuid)
from public, anon, authenticated, service_role;

revoke all on function
    private.enforce_participant_eligibility()
from public, anon, authenticated, service_role;

revoke all on function
    private.has_ready_participant_document(
        uuid, uuid, text, text, uuid
    )
from public, anon, authenticated, service_role;

revoke all on function
    private.evaluate_participant_readiness(uuid)
from public, anon, authenticated, service_role;

revoke all on function
    private.enforce_verification_readiness()
from public, anon, authenticated, service_role;

revoke all on function
    private.guard_verified_participant_status()
from public, anon, authenticated, service_role;

revoke all on function
    public.get_participant_verification_readiness(uuid)
from public, anon, authenticated, service_role;

revoke all on function
    public.get_edition_eligibility_settings()
from public, anon, authenticated, service_role;

revoke all on function
    public.update_edition_eligibility_settings(
        uuid, uuid, integer, integer, integer, date
    )
from public, anon, authenticated, service_role;

grant execute on function
    public.get_participant_verification_readiness(uuid)
to authenticated;

grant execute on function
    public.get_edition_eligibility_settings()
to authenticated;

grant execute on function
    public.update_edition_eligibility_settings(
        uuid, uuid, integer, integer, integer, date
    )
to authenticated;

commit;