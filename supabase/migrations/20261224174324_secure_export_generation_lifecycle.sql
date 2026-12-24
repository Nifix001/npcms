begin;

-- ==========================================
-- 1. GENERATION OPTIONS
-- ==========================================

alter table public.export_jobs
add column if not exists generation_options jsonb
not null default '{}'::jsonb;

alter table public.export_jobs
add column if not exists generation_token uuid;

alter table public.export_jobs
add constraint export_jobs_generation_options_check
check (
    jsonb_typeof(generation_options) = 'object'
    and octet_length(generation_options::text) <= 16384
);

-- ==========================================
-- 2. DOWNLOAD HISTORY
-- ==========================================

create table public.export_download_events (
    id uuid primary key default gen_random_uuid(),

    export_job_id uuid not null
        references public.export_jobs(id),

    downloaded_by uuid not null
        references public.profiles(id),

    created_at timestamptz not null default now()
);

create index export_download_events_job_idx
on public.export_download_events (
    export_job_id,
    created_at desc
);

alter table public.export_download_events
enable row level security;

revoke all on public.export_download_events
from public, anon, authenticated;

grant select on public.export_download_events
to authenticated;

create policy export_download_events_select
on public.export_download_events
for select
to authenticated
using (
    downloaded_by = auth.uid()
    and exists (
        select 1
        from public.export_jobs j
        where j.id = export_job_id
        and j.created_by = auth.uid()
        and private.can_access_export_scope(j.state_id)
    )
);

-- ==========================================
-- 3. ATOMIC JOB CLAIM
-- ==========================================

create or replace function public.claim_export_job(
    p_job_id uuid,
    p_actor_id uuid,
    p_options jsonb
)
returns public.export_jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_job public.export_jobs;
begin
    if p_actor_id is null
        or p_options is null
        or jsonb_typeof(p_options) <> 'object'
        or octet_length(p_options::text) > 16384
    then
        raise exception 'Invalid generation request'
        using errcode = '22023';
    end if;

    -- Re-evaluate authorization using the
    -- authenticated actor's identity.
    perform set_config(
        'request.jwt.claim.sub',
        p_actor_id::text,
        true
    );

    perform set_config(
        'request.jwt.claims',
        jsonb_build_object(
            'sub', p_actor_id,
            'role', 'authenticated'
        )::text,
        true
    );

    select *
    into v_job
    from public.export_jobs
    where id = p_job_id
    and created_by = p_actor_id
    for update;

    if not found then
        raise exception 'Export job unavailable'
        using errcode = '42501';
    end if;

    if not private.can_access_export_scope(
        v_job.state_id
    ) then
        raise exception 'Export scope denied'
        using errcode = '42501';
    end if;

    if v_job.status <> 'PENDING' then
        raise exception 'Export job is not pending'
        using errcode = '55000';
    end if;

    update public.export_jobs
    set
        status = 'PROCESSING',
        generation_options = p_options,
        generation_token = gen_random_uuid(),
        started_at = now(),
        error_message = null
    where id = p_job_id
    returning *
    into v_job;

    return v_job;
end;
$$;

-- ==========================================
-- 4. COMPLETE EXPORT JOB
-- ==========================================

create or replace function public.complete_export_job(
    p_job_id uuid,
    p_actor_id uuid,
    p_generation_token uuid,
    p_file_name text,
    p_storage_path text,
    p_file_size bigint,
    p_total_records integer
)
returns public.export_jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_job public.export_jobs;
    v_expected_path text;
begin
    perform set_config(
        'request.jwt.claim.sub',
        p_actor_id::text,
        true
    );

    perform set_config(
        'request.jwt.claims',
        jsonb_build_object(
            'sub', p_actor_id,
            'role', 'authenticated'
        )::text,
        true
    );

    select *
    into v_job
    from public.export_jobs
    where id = p_job_id
    and created_by = p_actor_id
    for update;

    if not found then
        raise exception 'Export job unavailable'
        using errcode = '42501';
    end if;

    if not private.can_access_export_scope(
        v_job.state_id
    ) then
        raise exception 'Export scope denied'
        using errcode = '42501';
    end if;

    if v_job.status <> 'PROCESSING'
        or v_job.generation_token
            is distinct from p_generation_token
        or p_generation_token is null
    then
        raise exception 'Invalid generation state'
        using errcode = '55000';
    end if;

    v_expected_path :=
        v_job.created_by::text
        || '/'
        || v_job.id::text
        || '/report.'
        || lower(v_job.file_format::text);

    if p_storage_path is distinct from v_expected_path
        or p_file_size is null
        or p_file_size <= 0
        or p_file_size > 4194304
        or p_total_records is null
        or p_total_records < 0
        or p_file_name is null
        or btrim(p_file_name) = ''
    then
        raise exception 'Invalid generated file metadata'
        using errcode = '22023';
    end if;

    if not exists (
        select 1
        from storage.objects
        where bucket_id = 'generated-exports'
        and name = p_storage_path
    ) then
        raise exception 'Generated file unavailable'
        using errcode = '55000';
    end if;

    update public.export_jobs
    set
        status = 'COMPLETED',
        file_name = p_file_name,
        storage_path = p_storage_path,
        file_size_bytes = p_file_size,
        total_records = p_total_records,
        completed_at = now(),
        expires_at = now() + interval '24 hours',
        error_message = null
    where id = p_job_id
    returning *
    into v_job;

    return v_job;
end;
$$;

-- ==========================================
-- 5. FAIL EXPORT JOB
-- ==========================================

create or replace function public.fail_export_job(
    p_job_id uuid,
    p_actor_id uuid,
    p_generation_token uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
    update public.export_jobs
    set
        status = 'FAILED',
        completed_at = now(),
        error_message =
            'Report generation failed. Generate the report again.'
    where id = p_job_id
    and created_by = p_actor_id
    and status = 'PROCESSING'
    and generation_token = p_generation_token;
end;
$$;

-- ==========================================
-- 6. RECOVER ABANDONED JOBS
-- ==========================================

create or replace function public.recover_stale_export_jobs(
    p_actor_id uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_count integer;
begin
    update public.export_jobs
    set
        status = 'FAILED',
        completed_at = now(),
        error_message =
            'Report generation timed out. Generate the report again.'
    where created_by = p_actor_id
    and (
        (
            status = 'PROCESSING'
            and started_at <
                now() - interval '15 minutes'
        )
        or
        (
            status = 'PENDING'
            and created_at <
                now() - interval '15 minutes'
        )
    );

    get diagnostics v_count = row_count;

    return v_count;
end;
$$;

-- ==========================================
-- 7. EXPIRE COMPLETED JOBS
-- ==========================================

create or replace function public.expire_export_jobs()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_count integer;
begin
    update public.export_jobs
    set status = 'EXPIRED'
    where status = 'COMPLETED'
    and expires_at <= now();

    get diagnostics v_count = row_count;

    return v_count;
end;
$$;

-- ==========================================
-- 8. RECORD DOWNLOAD LINK ISSUANCE
-- ==========================================

create or replace function public.record_export_download(
    p_job_id uuid,
    p_actor_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_job public.export_jobs;
begin
    perform set_config(
        'request.jwt.claim.sub',
        p_actor_id::text,
        true
    );

    perform set_config(
        'request.jwt.claims',
        jsonb_build_object(
            'sub', p_actor_id,
            'role', 'authenticated'
        )::text,
        true
    );

    select *
    into v_job
    from public.export_jobs
    where id = p_job_id
    and created_by = p_actor_id
    for update;

    if not found then
        raise exception 'Export job unavailable'
        using errcode = '42501';
    end if;

    if not private.can_access_export_scope(
        v_job.state_id
    ) then
        raise exception 'Export scope denied'
        using errcode = '42501';
    end if;

    if v_job.status <> 'COMPLETED'
        or v_job.expires_at is null
        or v_job.expires_at <= now()
        or v_job.storage_deleted_at is not null
    then
        raise exception 'Export file unavailable'
        using errcode = '55000';
    end if;

    insert into public.export_download_events (
        export_job_id,
        downloaded_by
    )
    values (
        p_job_id,
        p_actor_id
    );
end;
$$;

-- ==========================================
-- 9. RESTRICT PRIVILEGED FUNCTIONS
-- ==========================================

revoke all on function public.claim_export_job(
    uuid, uuid, jsonb
) from public, anon, authenticated;

revoke all on function public.complete_export_job(
    uuid, uuid, uuid, text, text, bigint, integer
) from public, anon, authenticated;

revoke all on function public.fail_export_job(
    uuid, uuid, uuid
) from public, anon, authenticated;

revoke all on function public.recover_stale_export_jobs(
    uuid
) from public, anon, authenticated;

revoke all on function public.expire_export_jobs()
from public, anon, authenticated;

revoke all on function public.record_export_download(
    uuid, uuid
) from public, anon, authenticated;

grant execute on function public.claim_export_job(
    uuid, uuid, jsonb
) to service_role;

grant execute on function public.complete_export_job(
    uuid, uuid, uuid, text, text, bigint, integer
) to service_role;

grant execute on function public.fail_export_job(
    uuid, uuid, uuid
) to service_role;

grant execute on function public.recover_stale_export_jobs(
    uuid
) to service_role;

grant execute on function public.expire_export_jobs()
to service_role;

grant execute on function public.record_export_download(
    uuid, uuid
) to service_role;

commit;