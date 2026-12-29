-- =====================================================
-- NPCMS PHASE 3.11.5
-- DATA MANAGEMENT AUDIT SECURITY CHECKS
-- =====================================================


-- 1. Audit event registry

select
    module,
    action,
    resource_type,
    allowed_outcomes,
    minimum_severity,
    allow_system_actor,
    is_active
from private.audit_event_definitions
where module in (
    'IMPORTS',
    'PHOTOS',
    'EXPORTS',
    'DOCUMENTS',
    'ID_CARDS'
)
order by module, action;


-- 2. Total centralized audit event definitions

select count(*) as total_registered_events
from private.audit_event_definitions;


-- 3. Installed audit triggers

select
    event_object_table,
    trigger_name,
    event_manipulation,
    action_timing
from information_schema.triggers
where event_object_schema = 'public'
and trigger_name in (
    'npcms_audit_import_job_activity',
    'npcms_audit_photo_upload_job_activity',
    'npcms_audit_export_job_activity',
    'npcms_audit_export_download_activity',
    'npcms_audit_document_upload_activity',
    'npcms_audit_id_card_event_activity'
)
order by event_object_table, event_manipulation;


-- 4. Enabled trigger status

select
    c.relname as table_name,
    t.tgname as trigger_name,
    t.tgenabled as enabled_status
from pg_trigger t
join pg_class c
    on c.oid = t.tgrelid
join pg_namespace n
    on n.oid = c.relnamespace
where n.nspname = 'public'
and t.tgname in (
    'npcms_audit_import_job_activity',
    'npcms_audit_photo_upload_job_activity',
    'npcms_audit_export_job_activity',
    'npcms_audit_export_download_activity',
    'npcms_audit_document_upload_activity',
    'npcms_audit_id_card_event_activity'
)
and not t.tgisinternal;


-- 5. Internal function permissions

select
    p.proname as function_name,
    p.prosecdef as security_definer,

    has_function_privilege(
        'anon',
        p.oid,
        'EXECUTE'
    ) as anonymous_execute,

    has_function_privilege(
        'authenticated',
        p.oid,
        'EXECUTE'
    ) as authenticated_execute,

    has_function_privilege(
        'service_role',
        p.oid,
        'EXECUTE'
    ) as service_role_execute

from pg_proc p
join pg_namespace n
    on n.oid = p.pronamespace
where n.nspname = 'private'
and p.proname in (
    'record_data_management_audit',
    'track_import_job_activity',
    'track_photo_upload_job_activity',
    'track_export_job_activity',
    'track_export_download_activity',
    'track_document_upload_activity',
    'track_id_card_event_activity'
)
order by p.proname;


-- 6. Recorded audit event counts

select
    module,
    action,
    outcome,
    count(*) as event_count
from public.audit_logs
where module in (
    'IMPORTS',
    'PHOTOS',
    'EXPORTS',
    'DOCUMENTS',
    'ID_CARDS'
)
group by module, action, outcome
order by module, action;


-- 7. Detect invalid failure outcomes
-- Expected: zero rows.

select
    id,
    action,
    outcome,
    severity
from public.audit_logs
where action in (
    'IMPORT_JOB_FAILED',
    'PHOTO_UPLOAD_JOB_FAILED',
    'EXPORT_JOB_FAILED'
)
and (
    outcome is distinct from 'FAILURE'
    or severity < 'WARNING'
);


-- 8. Detect cross-state audit violations
-- Expected: zero rows.

select
    id,
    action,
    actor_user_id,
    actor_state_id,
    state_id
from public.audit_logs
where module in (
    'IMPORTS',
    'PHOTOS',
    'EXPORTS',
    'DOCUMENTS',
    'ID_CARDS'
)
and actor_role = 'STATE_ADMIN'
and actor_state_id is distinct from state_id;


-- 9. Detect invalid resource types
-- Expected: zero rows.

select
    a.id,
    a.action,
    a.resource_type,
    d.resource_type as expected_resource_type
from public.audit_logs a
join private.audit_event_definitions d
    on d.action = a.action
where a.module in (
    'IMPORTS',
    'PHOTOS',
    'EXPORTS',
    'DOCUMENTS',
    'ID_CARDS'
)
and a.resource_type is distinct from d.resource_type;


-- 10. Detect invalid metadata
-- Expected: zero rows.

select
    id,
    action
from public.audit_logs
where module in (
    'IMPORTS',
    'PHOTOS',
    'EXPORTS',
    'DOCUMENTS',
    'ID_CARDS'
)
and not private.is_valid_audit_metadata(metadata);


-- 11. Detect unexpected system actors
-- Expected: zero rows.

select
    a.id,
    a.action
from public.audit_logs a
join private.audit_event_definitions d
    on d.action = a.action
where a.module in (
    'IMPORTS',
    'PHOTOS',
    'EXPORTS',
    'DOCUMENTS',
    'ID_CARDS'
)
and a.actor_user_id is null
and not d.allow_system_actor;


-- 12. Detect duplicate audit event IDs
-- Expected: zero rows.

select
    event_id,
    count(*) as duplicate_count
from public.audit_logs
group by event_id
having count(*) > 1;


-- 13. Compare export download events
-- against centralized audit records.

select
    d.id as download_event_id,
    d.export_job_id,
    d.downloaded_by,
    d.created_at,
    a.id as centralized_audit_id,
    a.action
from public.export_download_events d
left join public.audit_logs a
    on a.event_id = d.id
    and a.action = 'EXPORT_DOWNLOAD_AUTHORIZED'
order by d.created_at desc
limit 30;


-- 14. Compare ID card event history
-- against centralized audit records.

select
    e.id as card_event_id,
    e.event_type,
    e.participant_id,
    e.created_at,
    a.id as centralized_audit_id,
    a.action
from public.participant_id_card_events e
left join public.audit_logs a
    on a.event_id = e.id
order by e.created_at desc
limit 30;


-- 15. Recent data management audit activity

select
    id,
    module,
    action,
    actor_role,
    actor_user_id,
    state_id,
    resource_type,
    resource_id,
    outcome,
    severity,
    metadata,
    occurred_at
from public.audit_logs
where module in (
    'IMPORTS',
    'PHOTOS',
    'EXPORTS',
    'DOCUMENTS',
    'ID_CARDS'
)
order by occurred_at desc
limit 50;