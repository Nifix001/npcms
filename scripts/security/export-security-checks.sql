-- ==========================================
-- NPCMS EXPORT CENTRE SECURITY AUDIT
-- Phase 3.8.9
-- ==========================================

-- 1. Confirm row-level security is enabled.

select
    n.nspname as schema_name,
    c.relname as table_name,
    c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n
    on n.oid = c.relnamespace
where n.nspname = 'public'
and c.relname in (
    'export_jobs',
    'export_download_events'
);


-- 2. Inspect export RLS policies.

select
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
from pg_policies
where schemaname = 'public'
and tablename in (
    'export_jobs',
    'export_download_events'
)
order by tablename, policyname;


-- 3. Verify authenticated table permissions.

select
    table_name,
    privilege_type,
    grantee
from information_schema.role_table_grants
where table_schema = 'public'
and table_name in (
    'export_jobs',
    'export_download_events'
)
and grantee in (
    'authenticated',
    'anon'
)
order by table_name, grantee, privilege_type;


-- 4. Verify the export bucket is private.

select
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
from storage.buckets
where id = 'generated-exports';


-- 5. Inspect the restrictive storage policy.

select
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
from pg_policies
where schemaname = 'storage'
and tablename = 'objects'
and policyname = 'export_storage_access_guard';


-- 6. Verify privileged RPC access.

select
    p.proname as function_name,

    has_function_privilege(
        'anon',
        p.oid,
        'EXECUTE'
    ) as anonymous_access,

    has_function_privilege(
        'authenticated',
        p.oid,
        'EXECUTE'
    ) as authenticated_access,

    has_function_privilege(
        'service_role',
        p.oid,
        'EXECUTE'
    ) as service_role_access

from pg_proc p

join pg_namespace n
    on n.oid = p.pronamespace

where n.nspname = 'public'

and p.proname in (
    'create_export_job',
    'cancel_export_job',
    'claim_export_job',
    'complete_export_job',
    'fail_export_job',
    'recover_stale_export_jobs',
    'expire_export_jobs',
    'record_export_download'
)

order by p.proname;


-- 7. Identify invalid completed jobs.

select
    id,
    status,
    file_name,
    storage_path,
    file_size_bytes,
    completed_at,
    expires_at
from public.export_jobs
where status = 'COMPLETED'
and (
    file_name is null
    or storage_path is null
    or file_size_bytes is null
    or file_size_bytes <= 0
    or completed_at is null
    or expires_at is null
    or expires_at <= completed_at
);


-- 8. Identify invalid storage references.

select
    id,
    storage_path
from public.export_jobs
where storage_path is not null
and storage_path <> (
    created_by::text
    || '/'
    || id::text
    || '/report.'
    || lower(file_format::text)
);


-- 9. Identify abandoned generation jobs.

select
    id,
    status,
    created_at,
    started_at
from public.export_jobs
where (
    status = 'PROCESSING'
    and started_at <
        now() - interval '15 minutes'
)
or (
    status = 'PENDING'
    and created_at <
        now() - interval '15 minutes'
);


-- 10. Identify completed reports with missing
-- physical storage objects.

select
    j.id,
    j.storage_path,
    j.expires_at
from public.export_jobs j
left join storage.objects o
    on o.bucket_id = 'generated-exports'
    and o.name = j.storage_path
where j.status = 'COMPLETED'
and j.expires_at > now()
and j.storage_deleted_at is null
and o.id is null;


-- 11. Identify expired files requiring cleanup.

select
    id,
    storage_path,
    expires_at,
    storage_deleted_at
from public.export_jobs
where expires_at <= now()
and storage_path is not null
and storage_deleted_at is null;


-- 12. Identify possible orphaned storage objects.

select
    o.id,
    o.name,
    o.created_at
from storage.objects o
left join public.export_jobs j
    on j.storage_path = o.name
where o.bucket_id = 'generated-exports'
and j.id is null
and o.created_at <
    now() - interval '30 minutes';


-- 13. Inspect actual biometric and verification
-- enum values for report reconciliation.

select
    t.typname as enum_name,
    e.enumlabel as enum_value
from pg_type t
join pg_enum e
    on e.enumtypid = t.oid
join pg_namespace n
    on n.oid = t.typnamespace
where n.nspname = 'public'
and (
    t.typname ilike '%biometric%'
    or t.typname ilike '%verification%'
    or t.typname ilike '%exemption%'
)
order by t.typname, e.enumsortorder;


-- 14. Inspect actual participant status distribution.

select
    biometric_status,
    verification_status,
    count(*) as total_participants
from public.participants
where deleted_at is null
group by
    biometric_status,
    verification_status
order by
    biometric_status,
    verification_status;


-- 15. Inspect document availability metadata.

select
    document_type,
    upload_status,
    is_current,
    count(*) as total_documents
from public.participant_documents
where storage_deleted_at is null
group by
    document_type,
    upload_status,
    is_current
order by
    document_type,
    upload_status,
    is_current;