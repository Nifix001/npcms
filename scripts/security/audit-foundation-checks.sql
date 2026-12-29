-- =====================================================
-- NPCMS PHASE 3.11.1
-- CENTRALIZED AUDIT FOUNDATION SECURITY CHECKS
-- =====================================================

-- =====================================================
-- 1. Confirm table and RLS
-- =====================================================

select

    schemaname,

    tablename,

    rowsecurity

from pg_tables

where schemaname = 'public'

and tablename = 'audit_logs';

-- Expected: rowsecurity = true.

-- =====================================================
-- 2. Confirm table columns
-- =====================================================

select

    column_name,

    data_type,

    udt_name,

    is_nullable,

    column_default

from information_schema.columns

where table_schema = 'public'

and table_name = 'audit_logs'

order by ordinal_position;

-- =====================================================
-- 3. Confirm enum values
-- =====================================================

select

    t.typname as enum_name,

    e.enumlabel as enum_value,

    e.enumsortorder

from pg_type t

join pg_enum e

    on e.enumtypid = t.oid

join pg_namespace n

    on n.oid = t.typnamespace

where n.nspname = 'public'

and t.typname in (

    'audit_module',

    'audit_outcome',

    'audit_severity'

)

order by

    t.typname,

    e.enumsortorder;

-- =====================================================
-- 4. Direct table permissions
-- =====================================================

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

        'public.audit_logs',

        'SELECT'

    ) as can_select,

    has_table_privilege(

        role_name,

        'public.audit_logs',

        'INSERT'

    ) as can_insert,

    has_table_privilege(

        role_name,

        'public.audit_logs',

        'UPDATE'

    ) as can_update,

    has_table_privilege(

        role_name,

        'public.audit_logs',

        'DELETE'

    ) as can_delete,

    has_table_privilege(

        role_name,

        'public.audit_logs',

        'TRUNCATE'

    ) as can_truncate

from checked_roles;

-- Expected: all permissions false.

-- =====================================================
-- 5. Confirm column-level privileges
-- =====================================================

select

    grantee,

    column_name,

    privilege_type

from information_schema.column_privileges

where table_schema = 'public'

and table_name = 'audit_logs'

and grantee in (

    'PUBLIC',

    'anon',

    'authenticated',

    'service_role'

);

-- Expected: zero rows.

-- =====================================================
-- 6. Confirm audit constraints
-- =====================================================

select

    conname as constraint_name,

    pg_get_constraintdef(oid) as definition

from pg_constraint

where conrelid = 'public.audit_logs'::regclass

order by conname;

-- =====================================================
-- 7. Confirm audit indexes
-- =====================================================

select

    indexname,

    indexdef

from pg_indexes

where schemaname = 'public'

and tablename = 'audit_logs'

order by indexname;

-- =====================================================
-- 8. Confirm immutable record protection
-- =====================================================

select

    trigger_name,

    event_manipulation,

    action_timing,

    action_orientation

from information_schema.triggers

where event_object_schema = 'public'

and event_object_table = 'audit_logs'

order by

    trigger_name,

    event_manipulation;

-- Expected:
-- BEFORE UPDATE
-- BEFORE DELETE
-- BEFORE TRUNCATE

-- =====================================================
-- 9. Confirm private function permissions
-- =====================================================

select

    p.proname as function_name,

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

    'is_valid_audit_metadata',

    'is_valid_audit_changed_fields',

    'prevent_audit_log_mutation'

);

-- Expected: all execution permissions false.

-- =====================================================
-- 10. Test valid metadata
-- =====================================================

select private.is_valid_audit_metadata(

    '{
        "recordCount": 100,
        "successCount": 95,
        "failureCount": 5,
        "format": "XLSX",
        "bulk": true
    }'::jsonb

) as valid_metadata_accepted;

-- Expected: true.

-- =====================================================
-- 11. Test forbidden metadata
-- =====================================================

select

    not private.is_valid_audit_metadata(

        '{"password":"example"}'::jsonb

    ) as password_rejected,

    not private.is_valid_audit_metadata(

        '{"accessToken":"example"}'::jsonb

    ) as access_token_rejected,

    not private.is_valid_audit_metadata(

        '{"fingerprintTemplate":"example"}'::jsonb

    ) as biometric_template_rejected,

    not private.is_valid_audit_metadata(

        '{"recordCount":-1}'::jsonb

    ) as negative_count_rejected,

    not private.is_valid_audit_metadata(

        '{"recordCount":1.5}'::jsonb

    ) as fractional_count_rejected,

    not private.is_valid_audit_metadata(

        '{"status":{"value":"SUCCESS"}}'::jsonb

    ) as nested_object_rejected,

    not private.is_valid_audit_metadata(

        '{"jobId":"invalid-uuid"}'::jsonb

    ) as invalid_uuid_rejected;

-- Expected: all true.

-- =====================================================
-- 12. Test changed field validation
-- =====================================================

select

    private.is_valid_audit_changed_fields(

        array['full_name', 'school_id']

    ) as valid_fields_accepted,

    not private.is_valid_audit_changed_fields(

        array['full_name', 'full_name']

    ) as duplicate_fields_rejected,

    not private.is_valid_audit_changed_fields(

        array['full_name=Example']

    ) as malformed_field_rejected,

    not private.is_valid_audit_changed_fields(

        array['full_name', null]::text[]

    ) as null_field_rejected;

-- Expected: all true.

-- =====================================================
-- 13. Confirm administrator activity remains intact
-- =====================================================

select

    to_regclass(

        'public.administrator_activity_logs'

    ) is not null as administrator_activity_preserved;

-- Expected: true.

-- =====================================================
-- 14. Audit record count
-- =====================================================

select count(*) as total_audit_records

from public.audit_logs;