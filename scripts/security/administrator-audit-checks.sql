-- =====================================================
-- NPCMS PHASE 3.11.6
-- ADMINISTRATOR AND AUTHENTICATION AUDIT CHECKS
-- =====================================================


-- 1. Registered administrator audit events

select
    action,
    module,
    resource_type,
    minimum_severity,
    is_active
from private.audit_event_definitions
where action like 'ADMIN_%'
order by action;


-- 2. Total centralized registry count

select count(*) as total_registered_events
from private.audit_event_definitions;


-- 3. Confirm private audit views

select
    schemaname,
    viewname
from pg_views
where schemaname = 'private'
and viewname in (
    'administrator_audit_history',
    'visible_administrator_audit_history',
    'authentication_audit_history',
    'visible_authentication_audit_history'
)
order by viewname;


-- 4. Confirm private view permissions
-- Expected: all direct SELECT permissions false.

select
    c.relname as view_name,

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
where n.nspname = 'private'
and c.relname in (
    'administrator_audit_history',
    'visible_administrator_audit_history',
    'authentication_audit_history',
    'visible_authentication_audit_history'
);


-- 5. Confirm historical administrator activity mapping

select
    module,
    action,
    severity,
    count(*) as event_count
from private.administrator_audit_history
group by module, action, severity
order by module, action;


-- 6. Compare normalized and original activity counts

select

    (
        select count(*)
        from public.administrator_activity_logs
    ) as original_activity_count,

    (
        select count(*)
        from private.administrator_audit_history
    ) as normalized_activity_count;


-- 7. Confirm administrator audit metadata is valid
-- Expected: zero rows.

select
    id,
    action
from private.administrator_audit_history
where not private.is_valid_audit_metadata(metadata);


-- 8. Confirm changed fields are valid
-- Expected: zero rows.

select
    id,
    action
from private.administrator_audit_history
where not private.is_valid_audit_changed_fields(
    changed_fields
);


-- 9. Inspect administrator audit registry consistency
-- Expected: zero rows.

select
    h.id,
    h.action,
    h.module,
    h.resource_type
from private.administrator_audit_history h
left join private.audit_event_definitions d
    on d.action = h.action
where d.action is null
or d.module is distinct from h.module
or d.resource_type is distinct from h.resource_type;


-- 10. Inspect native authentication action names.
-- No raw authentication payload is returned.

select
    payload ->> 'action' as authentication_action,
    count(*) as event_count
from auth.audit_log_entries
group by payload ->> 'action'
order by event_count desc;


-- 11. Inspect normalized authentication activity

select
    action,
    count(*) as event_count
from private.authentication_audit_history
group by action
order by event_count desc;


-- 12. Confirm authentication view columns
-- No password, token, raw payload or IP address
-- columns should be present.

select
    column_name,
    data_type
from information_schema.columns
where table_schema = 'private'
and table_name = 'authentication_audit_history'
order by ordinal_position;


-- 13. Inspect authorization helper permissions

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
where n.nspname = 'private'
and p.proname =
    'can_view_normalized_admin_audit';


-- 14. Inspect recent administrator audit history

select
    id,
    action,
    actor_user_id,
    actor_role,
    target_user_id,
    target_role,
    previous_target_role,
    state_id,
    severity,
    occurred_at
from private.administrator_audit_history
order by occurred_at desc
limit 30;


-- 15. Inspect recent authentication history

select
    id,
    action,
    actor_user_id,
    occurred_at
from private.authentication_audit_history
order by occurred_at desc
limit 30;