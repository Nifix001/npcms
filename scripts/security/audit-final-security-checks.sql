-- =====================================================
-- NPCMS PHASE 3.11.9
-- FINAL AUDIT SECURITY CHECKS
-- =====================================================


-- 1. Registered audit events.
-- Expected: 59.

select count(*) as registered_events
from private.audit_event_definitions;


-- 2. Public audit RPC permissions.

select

    p.proname,

    p.prosecdef as security_definer,

    has_function_privilege(
        'anon',
        p.oid,
        'EXECUTE'
    ) as anon_execute,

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

where n.nspname = 'public'

and p.proname in (

    'get_audit_logs',

    'get_audit_event_details',

    'get_audit_export_snapshot',

    'record_backend_audit_event'

)

order by p.proname;


-- 3. Verify direct table and view access.

select

    n.nspname as schema_name,

    c.relname as object_name,

    has_table_privilege(
        'anon',
        c.oid,
        'SELECT'
    ) as anon_select,

    has_table_privilege(
        'authenticated',
        c.oid,
        'SELECT'
    ) as authenticated_select,

    has_table_privilege(
        'service_role',
        c.oid,
        'SELECT'
    ) as service_role_select

from pg_class c

join pg_namespace n
    on n.oid = c.relnamespace

where n.nspname in (
    'public',
    'private'
)

and c.relname in (

    'audit_logs',

    'administrator_activity_logs',

    'unified_visible_audit_history',

    'visible_administrator_audit_history',

    'visible_authentication_audit_history',

    'audit_export_rate_limits',

    'audit_retention_policy',

    'audit_legal_holds',

    'audit_retention_assessment'

)

order by n.nspname, c.relname;


-- 4. Duplicate centralized event IDs.
-- Expected: zero rows.

select

    event_id,

    count(*) as duplicate_count

from public.audit_logs

group by event_id

having count(*) > 1;


-- 5. Invalid audit metadata.
-- Expected: zero rows.

select

    id,

    action

from public.audit_logs

where not private.is_valid_audit_metadata(
    metadata
);


-- 6. Invalid changed field arrays.
-- Expected: zero rows.

select

    id,

    action

from public.audit_logs

where not private.is_valid_audit_changed_fields(
    changed_fields
);


-- 7. Unregistered centralized events.
-- Expected: zero rows.

select

    a.action,

    count(*) as record_count

from public.audit_logs a

left join private.audit_event_definitions d
    on d.action = a.action

where d.action is null

group by a.action;


-- 8. Registry consistency.
-- Expected: zero rows.

select

    a.id,

    a.action

from public.audit_logs a

join private.audit_event_definitions d
    on d.action = a.action

where

    a.module <> d.module

    or a.resource_type <> d.resource_type

    or not (
        a.outcome = any(d.allowed_outcomes)
    )

    or a.severity < d.minimum_severity

    or (
        d.requires_state
        and a.state_id is null
    )

    or (
        d.requires_resource
        and a.resource_id is null
    )

    or (
        not d.allow_system_actor
        and a.actor_user_id is null
    );


-- 9. Cross-state actor attribution inconsistencies.
-- Expected: zero rows.

select

    id,

    action,

    actor_state_id,

    state_id

from public.audit_logs

where actor_role = 'STATE_ADMIN'

and actor_state_id is distinct from state_id;


-- 10. Audit immutability triggers.

select

    event_object_table,

    trigger_name,

    event_manipulation,

    action_timing

from information_schema.triggers

where event_object_schema = 'public'

and event_object_table in (

    'audit_logs',

    'administrator_activity_logs'

)

order by

    event_object_table,

    trigger_name;


-- 11. Audit export rate limits.
-- Expected: zero rows.

select

    actor_user_id,

    window_start,

    request_count

from private.audit_export_rate_limits

where request_count > 5;


-- 12. Audit export generation records.

select

    action,

    actor_role,

    metadata ->> 'format' as format,

    metadata ->> 'recordCount' as record_count,

    occurred_at

from public.audit_logs

where action = 'AUDIT_EXPORT_GENERATED'

order by occurred_at desc

limit 50;


-- 13. Password-change audit records.

select

    event_id,

    actor_role,

    state_id,

    occurred_at

from public.audit_logs

where action = 'PASSWORD_CHANGED'

order by occurred_at desc

limit 50;


-- 14. Retention policy status.

select *

from private.audit_retention_assessment;


-- 15. Audit event distribution.

select

    module,

    outcome,

    count(*) as event_count

from public.audit_logs

group by module, outcome

order by module, outcome;


-- 16. Authentication events without a known
-- administrator membership.
--
-- These records must not appear in the
-- visible authentication history.

select count(*) as excluded_authentication_records

from private.authentication_audit_history h

where not exists (

    select 1

    from public.admin_memberships m

    where m.user_id = h.actor_user_id

);