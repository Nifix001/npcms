-- =====================================================
-- NPCMS PHASE 3.11.8
-- AUDIT DETAILS AND EXPORT SECURITY CHECKS
-- =====================================================

-- 1. Verify details RPC permissions.

select
    p.proname,
    p.prosecdef as security_definer,

    has_function_privilege(
        'anon', p.oid, 'EXECUTE'
    ) as anon_execute,

    has_function_privilege(
        'authenticated', p.oid, 'EXECUTE'
    ) as authenticated_execute,

    has_function_privilege(
        'service_role', p.oid, 'EXECUTE'
    ) as service_role_execute

from pg_proc p
join pg_namespace n
    on n.oid = p.pronamespace
where n.nspname = 'public'
and p.proname = 'get_audit_event_details';


-- 2. Verify the new audit export definition.

select
    action,
    module,
    resource_type,
    minimum_severity,
    requires_state,
    requires_resource,
    allow_system_actor,
    allowed_outcomes,
    is_active
from private.audit_event_definitions
where action = 'AUDIT_EXPORT_GENERATED';


-- 3. Expected registry count: 59.

select count(*) as registered_events
from private.audit_event_definitions;


-- 4. Inspect recorded audit exports.

select
    id,
    event_id,
    actor_user_id,
    actor_role,
    state_id,
    resource_id,
    metadata ->> 'format' as export_format,
    metadata ->> 'recordCount' as record_count,
    occurred_at
from public.audit_logs
where action = 'AUDIT_EXPORT_GENERATED'
order by occurred_at desc;


-- 5. Validate export metadata.
-- Expected: zero rows.

select
    id,
    event_id
from public.audit_logs
where action = 'AUDIT_EXPORT_GENERATED'
and (
    not private.is_valid_audit_metadata(metadata)
    or metadata ->> 'format' is null
    or metadata ->> 'format' not in ('CSV', 'XLSX')
    or metadata ->> 'recordCount' is null
    or resource_id is null
);


-- 6. Verify export record limits.
-- Expected: zero rows.

select
    id,
    metadata ->> 'recordCount' as record_count
from public.audit_logs
where action = 'AUDIT_EXPORT_GENERATED'
and (
    metadata ->> 'recordCount'
)::numeric > 5000;