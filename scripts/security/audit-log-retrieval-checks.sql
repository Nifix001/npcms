-- =====================================================
-- NPCMS PHASE 3.11.7
-- AUDIT RETRIEVAL SECURITY CHECKS
-- =====================================================


-- 1. Verify public RPC permissions.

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

and p.proname = 'get_audit_logs';


-- 2. Verify private unified view permissions.

select

    c.relname,

    has_table_privilege(
        'anon', c.oid, 'SELECT'
    ) as anon_select,

    has_table_privilege(
        'authenticated', c.oid, 'SELECT'
    ) as authenticated_select,

    has_table_privilege(
        'service_role', c.oid, 'SELECT'
    ) as service_role_select

from pg_class c

join pg_namespace n
    on n.oid = c.relnamespace

where n.nspname = 'private'

and c.relname = 'unified_visible_audit_history';


-- 3. Inspect centralized audit indexes.

select
    indexname,
    indexdef
from pg_indexes
where schemaname = 'public'
and tablename = 'audit_logs';


-- 4. Confirm that audit source columns
-- exclude unrestricted metadata and payloads.

select
    column_name,
    data_type
from information_schema.columns
where table_schema = 'private'
and table_name = 'unified_visible_audit_history'
order by ordinal_position;


-- 5. Confirm that all three roles exist.

select
    role,
    count(*) as administrator_count
from public.admin_memberships
where is_active = true
group by role;