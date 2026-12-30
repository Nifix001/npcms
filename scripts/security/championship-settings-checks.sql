-- =====================================================
-- Championship configuration inspection
-- =====================================================

SELECT
    year,
    name,
    status,
    is_current,
    registration_enabled,
    version,
    private.is_registration_available(id)
        AS registration_available
FROM public.championship_editions
ORDER BY year DESC;

-- =====================================================
-- Only one current championship
-- =====================================================

SELECT
    COUNT(*) AS current_edition_count
FROM public.championship_editions
WHERE is_current = true;

-- Expected: 1 for the current NPCMS configuration.

-- =====================================================
-- Registration protection triggers
-- =====================================================

SELECT
    c.relname AS table_name,
    t.tgname AS trigger_name,
    pg_get_triggerdef(t.oid) AS definition
FROM pg_trigger t
JOIN pg_class c
    ON c.oid = t.tgrelid
WHERE t.tgname IN (
    'npcms_guard_participant_registration',
    'npcms_guard_participant_edition',
    'npcms_guard_import_registration'
);

-- Expected: 3 rows.

-- =====================================================
-- Verify authenticated direct mutation restrictions
-- =====================================================

SELECT
    has_table_privilege(
        'authenticated',
        'public.championship_editions',
        'INSERT'
    ) AS can_insert_directly,

    has_table_privilege(
        'authenticated',
        'public.championship_editions',
        'UPDATE'
    ) AS can_update_directly,

    has_table_privilege(
        'authenticated',
        'public.championship_editions',
        'DELETE'
    ) AS can_delete_directly;

-- Expected: false, false, false.

-- =====================================================
-- Verify anonymous RPC restrictions
-- =====================================================

SELECT
    has_function_privilege(
        'anon',
        'public.get_championship_settings()',
        'EXECUTE'
    ) AS anonymous_can_read,

    has_function_privilege(
        'anon',
        'public.create_championship_edition(integer,text)',
        'EXECUTE'
    ) AS anonymous_can_create,

    has_function_privilege(
        'anon',
        'public.update_championship_edition(uuid,integer,text,public.championship_status,boolean,timestamptz,timestamptz,boolean)',
        'EXECUTE'
    ) AS anonymous_can_update;

-- Expected: false, false, false.

-- =====================================================
-- Verify audit event registry
-- =====================================================

SELECT
    action,
    module,
    resource_type,
    minimum_severity
FROM private.audit_event_definitions
WHERE action IN (
    'CHAMPIONSHIP_EDITION_CREATED',
    'CHAMPIONSHIP_EDITION_UPDATED'
);

-- Expected: 2 rows.

-- =====================================================
-- Inspect championship audit activity
-- =====================================================

SELECT
    action,
    resource_id,
    actor_role,
    changed_fields,
    metadata,
    occurred_at
FROM public.audit_logs
WHERE action IN (
    'CHAMPIONSHIP_EDITION_CREATED',
    'CHAMPIONSHIP_EDITION_UPDATED'
)
ORDER BY occurred_at DESC;