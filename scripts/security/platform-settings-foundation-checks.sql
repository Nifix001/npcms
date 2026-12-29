-- =====================================================
-- NPCMS PHASE 3.12.1
-- PLATFORM SETTINGS FOUNDATION CHECKS
-- =====================================================


-- 1. Verify the seeded settings record.
-- Expected: one general settings record.

select

    setting_key,

    setting_value,

    version,

    updated_at,

    updated_by

from private.platform_settings

where setting_key = 'general';


-- 2. Validate stored settings.
-- Expected: true.

select

    setting_key,

    private.is_valid_general_platform_settings(
        setting_value
    ) as valid_settings

from private.platform_settings

where setting_key = 'general';


-- 3. Verify RLS and direct access restrictions.

select

    n.nspname as schema_name,

    c.relname as table_name,

    c.relrowsecurity as rls_enabled,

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
        'authenticated',
        c.oid,
        'UPDATE'
    ) as authenticated_update,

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

    'platform_settings',

    'platform_settings_history'

);


-- 4. Verify RPC permissions.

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

    'get_general_platform_settings',

    'update_general_platform_settings'

);


-- 5. Verify settings history immutability triggers.

select

    trigger_name,

    event_manipulation,

    action_timing

from information_schema.triggers

where event_object_schema = 'private'

and event_object_table =
    'platform_settings_history';


-- 6. Inspect settings change history.

select

    id,

    request_id,

    setting_key,

    previous_version,

    new_version,

    changed_fields,

    changed_by,

    changed_at

from private.platform_settings_history

order by changed_at desc;


-- 7. Detect settings history without audit records.
-- Expected: zero rows.

select

    h.id,

    h.request_id,

    h.new_version

from private.platform_settings_history h

left join public.audit_logs a

    on a.event_id = h.id

    and a.action = 'PLATFORM_SETTINGS_UPDATED'

where a.id is null;


-- 8. Verify settings history version consistency.
-- Expected: zero rows.

select

    id,

    previous_version,

    new_version

from private.platform_settings_history

where new_version <> previous_version + 1;


-- 9. Verify current version matches recorded history.
-- Expected: zero rows.

select

    s.setting_key,

    s.version,

    coalesce(max(h.new_version), 1)
        as expected_version

from private.platform_settings s

left join private.platform_settings_history h

    on h.setting_key = s.setting_key

group by

    s.setting_key,

    s.version

having s.version <>
    coalesce(max(h.new_version), 1);


-- 10. Verify existing audit definition.

select

    action,

    module,

    resource_type,

    minimum_severity,

    is_active

from private.audit_event_definitions

where action = 'PLATFORM_SETTINGS_UPDATED';


-- 11. Reject unknown settings keys.
-- Expected: false.

select private.is_valid_general_platform_settings(

    setting_value ||

    jsonb_build_object(
        'allowNationalVerification',
        true
    )

) as invalid_settings_accepted

from private.platform_settings

where setting_key = 'general';


-- 12. Reject unsupported timezone.
-- Expected: false.

select private.is_valid_general_platform_settings(

    jsonb_set(

        setting_value,

        '{timezone}',

        '"America/New_York"'::jsonb

    )

) as invalid_timezone_accepted

from private.platform_settings

where setting_key = 'general';