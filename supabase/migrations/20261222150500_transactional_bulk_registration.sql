begin;

create or replace function public.execute_bulk_participant_registration(
    p_actor_id uuid,
    p_job_id uuid,
    p_validation_run_id uuid,
    p_input_hash text,
    p_rows jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_job public.import_jobs%rowtype;
    v_row public.import_job_rows%rowtype;
    v_participant public.participants%rowtype;

    v_item jsonb;
    v_row_number integer;
    v_ready_count integer;
    v_imported_count integer;
    v_failed_count integer;
    v_skipped_count integer;
    v_total_count integer;
    v_final_status public.bulk_job_status;
begin
    -- Only the trusted server client may execute this RPC.
    if auth.role() is distinct from 'service_role' then
        raise exception 'Unauthorized registration request.'
            using errcode = '42501';
    end if;

    if p_actor_id is null
        or p_job_id is null
        or p_validation_run_id is null
        or p_input_hash is null
        or p_input_hash !~ '^[a-f0-9]{64}$'
    then
        raise exception 'Invalid registration request.'
            using errcode = '22023';
    end if;

    -- Restore the authenticated administrator's identity
    -- for the existing authorization and registration functions.
    -- These settings are transaction-local.
    perform pg_catalog.set_config(
        'request.jwt.claim.sub',
        p_actor_id::text,
        true
    );

    perform pg_catalog.set_config(
        'request.jwt.claims',
        pg_catalog.jsonb_build_object(
            'sub', p_actor_id,
            'role', 'authenticated'
        )::text,
        true
    );

    perform pg_catalog.set_config(
        'request.jwt.claim.role',
        'authenticated',
        true
    );

    select *
    into v_job
    from public.import_jobs
    where id = p_job_id
    for update;

    if not found then
        raise exception 'Import job unavailable.'
            using errcode = '42501';
    end if;

    if v_job.created_by is distinct from p_actor_id
        or not coalesce(
            private.can_manage_bulk_jobs(v_job.state_id),
            false
        )
    then
        raise exception 'Import job access denied.'
            using errcode = '42501';
    end if;

    if v_job.validation_run_id
        is distinct from p_validation_run_id
        or v_job.validation_input_hash
        is distinct from p_input_hash
    then
        raise exception 'Validation session has changed.'
            using errcode = '55000';
    end if;

    -- Return the existing result when a completed request
    -- is repeated, rather than registering participants twice.
    if v_job.status in (
        'COMPLETED',
        'PARTIALLY_COMPLETED',
        'FAILED'
    ) and v_job.started_at is not null then

        select
            count(*)::integer,
            count(*) filter (
                where status = 'IMPORTED'
            )::integer,
            count(*) filter (
                where status = 'FAILED'
            )::integer
        into
            v_total_count,
            v_imported_count,
            v_failed_count
        from public.import_job_rows
        where import_job_id = v_job.id;

        return pg_catalog.jsonb_build_object(
            'jobId', v_job.id,
            'status', v_job.status,
            'totalParticipants', v_total_count,
            'importedParticipants', v_imported_count,
            'failedParticipants', v_failed_count,
            'skippedParticipants',
                v_total_count
                - v_imported_count
                - v_failed_count
        );
    end if;

    if v_job.status <> 'READY'
        or v_job.validation_completed_at is null
    then
        raise exception 'Import job is not ready.'
            using errcode = '55000';
    end if;

    if p_rows is null
        or pg_catalog.jsonb_typeof(p_rows) <> 'array'
    then
        raise exception 'Invalid registration rows.'
            using errcode = '22023';
    end if;

    if pg_catalog.jsonb_array_length(p_rows) > 100
        or pg_catalog.pg_column_size(p_rows) > 2621440
    then
        raise exception 'Registration batch limit exceeded.'
            using errcode = '22023';
    end if;

    select count(*)::integer
    into v_total_count
    from public.import_job_rows
    where import_job_id = v_job.id;

    if v_total_count <> v_job.total_rows then
        raise exception 'Import row count mismatch.'
            using errcode = '55000';
    end if;

    select count(*)::integer
    into v_ready_count
    from public.import_job_rows
    where import_job_id = v_job.id
        and status = 'VALID'
        and requires_manual_review = false;

    if v_ready_count = 0 or v_ready_count > 100 then
        raise exception 'Invalid registration batch size.'
            using errcode = '22023';
    end if;

    -- Prevent duplicate source rows in the submitted payload.
    if exists (
        select 1
        from pg_catalog.jsonb_array_elements(p_rows) as item
        group by item ->> 'rowNumber'
        having count(*) > 1
    ) then
        raise exception 'Duplicate registration source rows.'
            using errcode = '22023';
    end if;

    update public.import_jobs
    set status = 'PROCESSING'
    where id = v_job.id;

    for v_item in
        select value
        from pg_catalog.jsonb_array_elements(p_rows)
        order by (value ->> 'rowNumber')::integer
    loop
        v_row_number := (v_item ->> 'rowNumber')::integer;

        select *
        into v_row
        from public.import_job_rows
        where import_job_id = v_job.id
            and row_number = v_row_number
        for update;

        if not found then
            raise exception 'Registration source row unavailable.'
                using errcode = '55000';
        end if;

        if v_row.status <> 'VALID'
            or v_row.requires_manual_review
            or v_row.participant_id is not null
            or v_row.participant_reference
                is distinct from (v_item ->> 'participantRef')
        then
            raise exception 'Registration source row has changed.'
                using errcode = '55000';
        end if;

        -- Use a PostgreSQL exception block as a row-level
        -- savepoint for expected uniqueness conflicts.
        begin
            select *
            into v_participant
            from public.register_participant(
                v_job.edition_id,
                v_job.state_id,
                (v_item ->> 'schoolId')::uuid,
                v_item -> 'personal',
                v_item -> 'sports'
            );

            if v_participant.id is null
                or v_participant.state_id
                    is distinct from v_job.state_id
                or v_participant.edition_id
                    is distinct from v_job.edition_id
            then
                raise exception 'Registration scope mismatch.'
                    using errcode = '55000';
            end if;

            update public.import_job_rows
            set
                participant_id = v_participant.id,
                passport_filename = v_item ->> 'passportFilename',
                status = 'IMPORTED'
            where id = v_row.id;

        exception
            when unique_violation then
                update public.import_job_rows
                set
                    status = 'FAILED',
                    validation_errors =
                        pg_catalog.jsonb_build_array(
                            pg_catalog.jsonb_build_object(
                                'code', 'REGISTRATION_CONFLICT',
                                'severity', 'ERROR'
                            )
                        )
                where id = v_row.id;
        end;
    end loop;

    -- Previously eligible rows that failed fresh server-side
    -- validation must not be registered.
    update public.import_job_rows
    set
        status = 'SKIPPED',
        validation_errors =
            pg_catalog.jsonb_build_array(
                pg_catalog.jsonb_build_object(
                    'code', 'REVALIDATION_REQUIRED',
                    'severity', 'ERROR'
                )
            )
    where import_job_id = v_job.id
        and status = 'VALID'
        and requires_manual_review = false;

    select
        count(*) filter (
            where status = 'IMPORTED'
        )::integer,
        count(*) filter (
            where status = 'FAILED'
        )::integer
    into
        v_imported_count,
        v_failed_count
    from public.import_job_rows
    where import_job_id = v_job.id;

    v_skipped_count :=
        v_total_count
        - v_imported_count
        - v_failed_count;

    if v_imported_count = v_total_count then
        v_final_status := 'COMPLETED';

    elsif v_imported_count > 0 then
        v_final_status := 'PARTIALLY_COMPLETED';

    else
        v_final_status := 'FAILED';
    end if;

    update public.import_jobs
    set
        status = v_final_status,
        error_message = case
            when v_final_status = 'FAILED'
                then 'No participants were registered.'
            else null
        end
    where id = v_job.id;

    return pg_catalog.jsonb_build_object(
        'jobId', v_job.id,
        'status', v_final_status,
        'totalParticipants', v_total_count,
        'importedParticipants', v_imported_count,
        'failedParticipants', v_failed_count,
        'skippedParticipants', v_skipped_count
    );
end;
$$;

revoke all on function
    public.execute_bulk_participant_registration(
        uuid,
        uuid,
        uuid,
        text,
        jsonb
    )
from public, anon, authenticated;

grant execute on function
    public.execute_bulk_participant_registration(
        uuid,
        uuid,
        uuid,
        text,
        jsonb
    )
to service_role;

commit;