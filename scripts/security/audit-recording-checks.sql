-- =====================================================
-- NPCMS PHASE 3.11.2
-- AUDIT RECORDING SECURITY INSPECTION
-- =====================================================


-- 1. Confirm event registry.

select

    module,

    count(*) as registered_events

from private.audit_event_definitions

where is_active = true

group by module

order by module;


-- 2. Confirm all event definitions.

select

    action,

    module,

    resource_type,

    requires_state,

    requires_resource,

    allow_system_actor,

    allowed_outcomes,

    minimum_severity

from private.audit_event_definitions

order by module, action;


-- 3. Confirm system actor restrictions.

select

    action,

    module

from private.audit_event_definitions

where allow_system_actor = true;


-- Expected:
-- SYSTEM_MAINTENANCE_COMPLETED
-- SYSTEM_MAINTENANCE_FAILED


-- 4. Confirm registry RLS.

select

    schemaname,

    tablename,

    rowsecurity

from pg_tables

where schemaname = 'private'

and tablename = 'audit_event_definitions';


-- Expected: rowsecurity = true.


-- 5. Confirm registry permissions.

with checked_roles(role_name) as (

    values

        ('anon'),

        ('authenticated'),

        ('service_role')

)

select

    role_name,

    has_table_privilege(

        role_name,

        'private.audit_event_definitions',

        'SELECT'

    ) as can_select,

    has_table_privilege(

        role_name,

        'private.audit_event_definitions',

        'INSERT'

    ) as can_insert,

    has_table_privilege(

        role_name,

        'private.audit_event_definitions',

        'UPDATE'

    ) as can_update,

    has_table_privilege(

        role_name,

        'private.audit_event_definitions',

        'DELETE'

    ) as can_delete

from checked_roles;


-- Expected: all false.


-- 6. Confirm function execution permissions.

select

    n.nspname as schema_name,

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

    ) as service_role_execute,

    p.proconfig as configuration

from pg_proc p

join pg_namespace n

    on n.oid = p.pronamespace

where p.proname in (

    'record_audit_event',

    'record_current_admin_audit_event',

    'record_backend_audit_event'

)

and n.nspname in (

    'public',

    'private'

)

order by n.nspname, p.proname;


-- Expected:
-- Anonymous execution: false for all.
-- Authenticated execution: false for all.
-- Service role execution:
-- true only for public.record_backend_audit_event.


-- 7. Confirm direct audit insertion remains prohibited.

select

    has_table_privilege(

        'anon',

        'public.audit_logs',

        'INSERT'

    ) as anonymous_insert,

    has_table_privilege(

        'authenticated',

        'public.audit_logs',

        'INSERT'

    ) as authenticated_insert,

    has_table_privilege(

        'service_role',

        'public.audit_logs',

        'INSERT'

    ) as service_role_insert;


-- Expected: all false.


-- 8. Check duplicate audit event identifiers.

select

    event_id,

    count(*) as duplicate_count

from public.audit_logs

group by event_id

having count(*) > 1;


-- Expected: zero rows.


-- 9. Check registered event count.

select count(*) as total_registered_events

from private.audit_event_definitions;


-- Expected for the initial migration: 38.


-- 10. Audit record distribution.

select

    module,

    outcome,

    count(*) as total_events

from public.audit_logs

group by module, outcome

order by module, outcome;