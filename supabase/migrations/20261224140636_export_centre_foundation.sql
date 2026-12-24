begin;

-- =====================================================
-- 1. EXPORT ENUMS
-- =====================================================

create type public.export_report_type as enum (
    'PARTICIPANTS',
    'SCHOOLS',
    'STATES',
    'SPORTS',
    'VERIFICATION',
    'BIOMETRIC_COMPLIANCE',
    'DOCUMENT_COMPLIANCE',
    'NATIONAL_SUMMARY'
);

create type public.export_file_format as enum (
    'XLSX',
    'CSV',
    'PDF'
);

create type public.export_job_status as enum (
    'PENDING',
    'PROCESSING',
    'COMPLETED',
    'FAILED',
    'CANCELLED',
    'EXPIRED'
);

-- =====================================================
-- 2. EXPORT JOBS TABLE
-- =====================================================

create table public.export_jobs (
    id uuid primary key
        default gen_random_uuid(),

    edition_id uuid not null
        references public.championship_editions(id),

    state_id uuid
        references public.states(id),

    report_type public.export_report_type
        not null,

    file_format public.export_file_format
        not null,

    status public.export_job_status
        not null default 'PENDING',

    filters jsonb
        not null default '{}'::jsonb,

    file_name text,

    storage_path text unique,

    file_size_bytes bigint,

    total_records integer
        not null default 0,

    error_message text,

    created_by uuid not null
        references public.profiles(id),

    client_request_id uuid not null,

    created_at timestamptz
        not null default now(),

    updated_at timestamptz
        not null default now(),

    started_at timestamptz,

    completed_at timestamptz,

    expires_at timestamptz,

    storage_deleted_at timestamptz,

    constraint export_jobs_request_unique
        unique (created_by, client_request_id),

    constraint export_jobs_filters_object
        check (
            jsonb_typeof(filters) = 'object'
        ),

    constraint export_jobs_filters_size
        check (
            octet_length(filters::text) <= 16384
        ),

    constraint export_jobs_total_records_valid
        check (total_records >= 0),

    constraint export_jobs_file_size_valid
        check (
            file_size_bytes is null
            or file_size_bytes > 0
        ),

    constraint export_jobs_completed_file_required
        check (
            status <> 'COMPLETED'
            or (
                file_name is not null
                and storage_path is not null
                and file_size_bytes is not null
                and completed_at is not null
                and expires_at is not null
            )
        ),

    constraint export_jobs_expiry_valid
        check (
            expires_at is null
            or (
                completed_at is not null
                and expires_at > completed_at
            )
        ),

    constraint export_jobs_national_scope
        check (
            report_type <> 'NATIONAL_SUMMARY'
            or state_id is null
        ),

    constraint export_jobs_storage_path_scope
        check (
            storage_path is null
            or storage_path =
                created_by::text
                || '/'
                || id::text
                || '/report.'
                || case file_format
                    when 'XLSX' then 'xlsx'
                    when 'CSV' then 'csv'
                    when 'PDF' then 'pdf'
                end
        )
);

-- =====================================================
-- 3. INDEXES
-- =====================================================

create index export_jobs_created_by_idx
on public.export_jobs (
    created_by,
    created_at desc
);

create index export_jobs_state_idx
on public.export_jobs (
    state_id,
    created_at desc
);

create index export_jobs_edition_idx
on public.export_jobs (edition_id);

create index export_jobs_status_idx
on public.export_jobs (status);

create index export_jobs_expiry_idx
on public.export_jobs (expires_at)
where status = 'COMPLETED';

-- =====================================================
-- 4. UPDATED AT TRIGGER
-- =====================================================

create trigger set_export_jobs_updated_at
before update on public.export_jobs
for each row
execute function public.set_updated_at();

-- =====================================================
-- 5. EXPORT SCOPE AUTHORIZATION
-- =====================================================

create or replace function private.can_access_export_scope(
    p_state_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select
        auth.uid() is not null

        and private.is_active_admin()

        and (
            (
                p_state_id is null

                and private.current_admin_role()
                    in (
                        'SUPER_ADMIN',
                        'NATIONAL_ADMIN'
                    )
            )

            or (
                p_state_id is not null

                and private.can_access_state(
                    p_state_id
                )
            )
        );
$$;

revoke all on function
private.can_access_export_scope(uuid)
from public, anon, authenticated;

grant execute on function
private.can_access_export_scope(uuid)
to authenticated;

-- =====================================================
-- 6. ROW LEVEL SECURITY
-- =====================================================

alter table public.export_jobs
enable row level security;

revoke all on public.export_jobs
from public, anon, authenticated;

grant select on public.export_jobs
to authenticated;

create policy export_jobs_select_policy
on public.export_jobs
for select
to authenticated
using (
    created_by = auth.uid()

    and private.can_access_export_scope(
        state_id
    )
);

-- No direct authenticated INSERT, UPDATE or DELETE.
-- All job mutations use controlled RPCs.

-- =====================================================
-- 7. CREATE EXPORT JOB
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

    if p_filters is null
        or jsonb_typeof(p_filters) <> 'object'
        or octet_length(p_filters::text) > 16384
    then
        raise exception 'Invalid export filters'
            using errcode = '22023';
    end if;

    -- Phase 3.8.1 only supports empty filters.
    -- Phase 3.8.2 will introduce an allowlist
    -- with independent database validation.

    if p_filters <> '{}'::jsonb then
        raise exception
            'Advanced export filters are not enabled'
            using errcode = '22023';
    end if;

    if not exists (
        select 1
        from public.championship_editions
        where id = p_edition_id
    ) then
        raise exception 'Championship edition unavailable'
            using errcode = '22023';
    end if;

    -- Serialize requests from the same administrator.
    -- This prevents duplicate creation and quota races.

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

    -- Provisional per-administrator job limit.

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

-- =====================================================
-- 8. CANCEL PENDING EXPORT JOB
-- =====================================================

create or replace function public.cancel_export_job(
    p_job_id uuid
)
returns public.export_jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_job public.export_jobs;
begin
    select *
    into v_job
    from public.export_jobs
    where id = p_job_id
        and created_by = auth.uid()
        and private.can_access_export_scope(
            state_id
        )
    for update;

    if not found then
        raise exception 'Export job unavailable'
            using errcode = '42501';
    end if;

    if v_job.status = 'CANCELLED' then
        return v_job;
    end if;

    if v_job.status <> 'PENDING' then
        raise exception
            'Only pending export jobs can be cancelled'
            using errcode = '55000';
    end if;

    update public.export_jobs
    set status = 'CANCELLED',
        completed_at = now()
    where id = v_job.id
    returning *
    into v_job;

    return v_job;
end;
$$;

revoke all on function
public.cancel_export_job(uuid)
from public, anon, authenticated;

grant execute on function
public.cancel_export_job(uuid)
to authenticated;

-- =====================================================
-- 9. PRIVATE EXPORT STORAGE
-- =====================================================

insert into storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
values (
    'generated-exports',
    'generated-exports',
    false,
    52428800,
    array[
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/csv',
        'application/pdf'
    ]
);

-- Restrictive policy protects this bucket even if
-- another permissive Storage policy exists.

create policy export_storage_access_guard
on storage.objects
as restrictive
for all
to authenticated, anon
using (
    bucket_id <> 'generated-exports'
)
with check (
    bucket_id <> 'generated-exports'
);

-- The trusted server will generate files and issue
-- short-lived signed download URLs in Phase 3.8.7.
-- No direct browser upload or download is enabled.

commit;