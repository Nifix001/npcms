begin;

-- =====================================================
-- 1. VALIDATE EXPORT FILTERS
-- =====================================================

create or replace function private.validate_export_filters(
    p_edition_id uuid,
    p_state_id uuid,
    p_report_type public.export_report_type,
    p_filters jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_key text;
    v_school_id uuid;
    v_sport_id uuid;
    v_event_id uuid;
    v_date_from date;
    v_date_to date;
begin
    if p_filters is null
        or jsonb_typeof(p_filters) <> 'object'
        or octet_length(p_filters::text) > 16384
    then
        raise exception 'Invalid export filters'
            using errcode = '22023';
    end if;

    -- Only explicitly supported filters are permitted.

    for v_key in
        select jsonb_object_keys(p_filters)
    loop
        if v_key not in (
            'schoolId',
            'sportId',
            'eventId',
            'gender',
            'verificationStatus',
            'biometricStatus',
            'dateFrom',
            'dateTo'
        ) then
            raise exception 'Unsupported export filter'
                using errcode = '22023';
        end if;

        if jsonb_typeof(p_filters -> v_key)
            <> 'string'
        then
            raise exception 'Invalid filter value'
                using errcode = '22023';
        end if;

        if length(p_filters ->> v_key) > 100
            or btrim(p_filters ->> v_key) = ''
        then
            raise exception 'Invalid filter value'
                using errcode = '22023';
        end if;
    end loop;

    -- Aggregate reports initially support only
    -- championship edition and state scope.

    if p_report_type in (
        'SCHOOLS',
        'STATES',
        'SPORTS',
        'NATIONAL_SUMMARY'
    )
        and p_filters <> '{}'::jsonb
    then
        raise exception
            'Unsupported filters for this report category'
            using errcode = '22023';
    end if;

    -- =================================================
    -- SCHOOL VALIDATION
    -- =================================================

    if p_filters ? 'schoolId' then
        v_school_id :=
            (p_filters ->> 'schoolId')::uuid;

        if p_state_id is null then
            raise exception
                'Select a state before selecting a school'
                using errcode = '22023';
        end if;

        if not exists (
            select 1
            from public.schools
            where id = v_school_id
                and state_id = p_state_id
                and deleted_at is null
        ) then
            raise exception
                'School unavailable in selected state'
                using errcode = '22023';
        end if;
    end if;

    -- =================================================
    -- SPORT VALIDATION
    -- =================================================

    if p_filters ? 'sportId' then
        v_sport_id :=
            (p_filters ->> 'sportId')::uuid;

        if not exists (
            select 1
            from public.sports
            where id = v_sport_id
        ) then
            raise exception 'Sport unavailable'
                using errcode = '22023';
        end if;
    end if;

    -- =================================================
    -- CHAMPIONSHIP EVENT VALIDATION
    -- =================================================

    if p_filters ? 'eventId' then
        v_event_id :=
            (p_filters ->> 'eventId')::uuid;

        if v_sport_id is null then
            raise exception
                'Select a sport before selecting an event'
                using errcode = '22023';
        end if;

        if not exists (
            select 1
            from public.championship_events
            where id = v_event_id
                and sport_id = v_sport_id
                and edition_id = p_edition_id
        ) then
            raise exception
                'Event unavailable for selected sport and edition'
                using errcode = '22023';
        end if;
    end if;

    -- =================================================
    -- GENDER VALIDATION
    -- =================================================

    if p_filters ? 'gender'
        and p_filters ->> 'gender'
            not in ('MALE', 'FEMALE')
    then
        raise exception 'Invalid gender filter'
            using errcode = '22023';
    end if;

    -- =================================================
    -- VERIFICATION STATUS
    -- =================================================

    if p_filters ? 'verificationStatus'
        and p_filters ->> 'verificationStatus'
            not in (
                'PENDING',
                'VERIFIED',
                'REJECTED'
            )
    then
        raise exception
            'Invalid verification status'
            using errcode = '22023';
    end if;

    -- =================================================
    -- BIOMETRIC REPORT STATUS
    -- =================================================

    -- These are reporting categories, not direct
    -- casts to the biometric enrollment database enum.

    if p_filters ? 'biometricStatus'
        and p_filters ->> 'biometricStatus'
            not in (
                'ENROLLED',
                'NOT_ENROLLED',
                'EXEMPTED'
            )
    then
        raise exception
            'Invalid biometric reporting status'
            using errcode = '22023';
    end if;

    -- =================================================
    -- REGISTRATION DATE RANGE
    -- =================================================

    if p_filters ? 'dateFrom' then
        if (p_filters ->> 'dateFrom')
            !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        then
            raise exception 'Invalid start date'
                using errcode = '22023';
        end if;

        v_date_from :=
            (p_filters ->> 'dateFrom')::date;
    end if;

    if p_filters ? 'dateTo' then
        if (p_filters ->> 'dateTo')
            !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        then
            raise exception 'Invalid end date'
                using errcode = '22023';
        end if;

        v_date_to :=
            (p_filters ->> 'dateTo')::date;
    end if;

    if v_date_from is not null
        and v_date_to is not null
        and v_date_from > v_date_to
    then
        raise exception
            'Start date cannot exceed end date'
            using errcode = '22023';
    end if;
end;
$$;

revoke all on function private.validate_export_filters(
    uuid,
    uuid,
    public.export_report_type,
    jsonb
)
from public, anon, authenticated;

-- =====================================================
-- 2. VALIDATE ALL NEW EXPORT JOBS
-- =====================================================

create or replace function private.guard_export_job_filters()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if tg_op = 'UPDATE' then
        if new.edition_id
                is distinct from old.edition_id

            or new.state_id
                is distinct from old.state_id

            or new.report_type
                is distinct from old.report_type

            or new.file_format
                is distinct from old.file_format

            or new.filters
                is distinct from old.filters

            or new.created_by
                is distinct from old.created_by

            or new.client_request_id
                is distinct from old.client_request_id
        then
            raise exception
                'Export configuration cannot be modified'
                using errcode = '55000';
        end if;

        return new;
    end if;

    perform private.validate_export_filters(
        new.edition_id,
        new.state_id,
        new.report_type,
        new.filters
    );

    return new;
end;
$$;

create trigger guard_export_job_filters
before insert or update
on public.export_jobs
for each row
execute function private.guard_export_job_filters();

-- =====================================================
-- 3. UPDATE EXPORT JOB CREATION RPC
-- =====================================================

create or replace function public.create_export_job(
    p_request_id uuid,
    p_edition_id uuid,
    p_state_id uuid,
    p_report_type public.export_report_type,
    p_file_format public.export_file_format,
    p_filters jsonb default '{}'::jsonb
)
returns public.export_jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_job public.export_jobs;
    v_actor uuid;
begin
    v_actor := auth.uid();

    if v_actor is null
        or not private.can_access_export_scope(
            p_state_id
        )
    then
        raise exception 'Export access denied'
            using errcode = '42501';
    end if;

    if p_request_id is null
        or p_edition_id is null
        or p_report_type is null
        or p_file_format is null
    then
        raise exception 'Invalid export request'
            using errcode = '22023';
    end if;

    if p_report_type = 'NATIONAL_SUMMARY'
        and p_state_id is not null
    then
        raise exception
            'National reports require national scope'
            using errcode = '22023';
    end if;

    if not exists (
        select 1
        from public.championship_editions
        where id = p_edition_id
    ) then
        raise exception
            'Championship edition unavailable'
            using errcode = '22023';
    end if;

    perform pg_advisory_xact_lock(
        hashtextextended(
            'npcms-export:' || v_actor::text,
            0
        )
    );

    select *
    into v_job
    from public.export_jobs
    where created_by = v_actor
        and client_request_id = p_request_id;

    if found then
        if v_job.edition_id
                is distinct from p_edition_id

            or v_job.state_id
                is distinct from p_state_id

            or v_job.report_type
                is distinct from p_report_type

            or v_job.file_format
                is distinct from p_file_format

            or v_job.filters
                is distinct from p_filters
        then
            raise exception
                'Export request identifier already used'
                using errcode = '23505';
        end if;

        return v_job;
    end if;

    perform private.validate_export_filters(
        p_edition_id,
        p_state_id,
        p_report_type,
        p_filters
    );

    if (
        select count(*)
        from public.export_jobs
        where created_by = v_actor
            and status in (
                'PENDING',
                'PROCESSING'
            )
    ) >= 5 then
        raise exception
            'Maximum active export jobs reached'
            using errcode = '55000';
    end if;

    insert into public.export_jobs (
        edition_id,
        state_id,
        report_type,
        file_format,
        filters,
        created_by,
        client_request_id
    )
    values (
        p_edition_id,
        p_state_id,
        p_report_type,
        p_file_format,
        p_filters,
        v_actor,
        p_request_id
    )
    returning *
    into v_job;

    return v_job;
end;
$$;

revoke all on function public.create_export_job(
    uuid,
    uuid,
    uuid,
    public.export_report_type,
    public.export_file_format,
    jsonb
)
from public, anon, authenticated;

grant execute on function public.create_export_job(
    uuid,
    uuid,
    uuid,
    public.export_report_type,
    public.export_file_format,
    jsonb
)
to authenticated;

commit;