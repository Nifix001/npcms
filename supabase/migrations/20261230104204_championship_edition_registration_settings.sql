BEGIN;

-- =====================================================
-- 1. Extend the existing championship editions table
-- =====================================================

ALTER TABLE public.championship_editions
ADD COLUMN registration_enabled boolean NOT NULL DEFAULT true,
ADD COLUMN version integer NOT NULL DEFAULT 1,
ADD COLUMN updated_by uuid;

ALTER TABLE public.championship_editions
ADD CONSTRAINT championship_edition_positive_version
CHECK (version > 0);

-- Preserve existing edition names, dates and statuses.

-- =====================================================
-- 2. Restrict direct championship edition mutations
-- =====================================================

ALTER TABLE public.championship_editions
ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE
ON public.championship_editions
FROM PUBLIC, anon, authenticated;

-- Existing authenticated SELECT policy is preserved.

-- =====================================================
-- 3. Central registration availability function
-- =====================================================

CREATE OR REPLACE FUNCTION private.is_registration_available(
    p_edition_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.championship_editions e
        WHERE e.id = p_edition_id
          AND e.is_current = true
          AND e.status = 'REGISTRATION_OPEN'
          AND e.registration_enabled = true
          AND e.registration_opens_at IS NOT NULL
          AND e.registration_closes_at IS NOT NULL
          AND statement_timestamp() >= e.registration_opens_at
          AND statement_timestamp() < e.registration_closes_at
    );
$$;

REVOKE ALL
ON FUNCTION private.is_registration_available(uuid)
FROM PUBLIC, anon, authenticated, service_role;

-- =====================================================
-- 4. Transactional registration enforcement
-- =====================================================

CREATE OR REPLACE FUNCTION private.assert_registration_available(
    p_edition_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_edition public.championship_editions%ROWTYPE;
    v_now timestamptz;
BEGIN
    -- Serialize registration against edition configuration
    -- changes. The lock is held until transaction completion.

    SELECT *
    INTO v_edition
    FROM public.championship_editions
    WHERE id = p_edition_id
    FOR SHARE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Championship edition does not exist.'
            USING ERRCODE = '22023';
    END IF;

    v_now := clock_timestamp();

    IF NOT v_edition.is_current
       OR v_edition.status <> 'REGISTRATION_OPEN'
       OR NOT v_edition.registration_enabled
       OR v_edition.registration_opens_at IS NULL
       OR v_edition.registration_closes_at IS NULL
       OR v_now < v_edition.registration_opens_at
       OR v_now >= v_edition.registration_closes_at
    THEN
        RAISE EXCEPTION
            'Participant registration is not available for this championship edition.'
            USING ERRCODE = '55000';
    END IF;
END;
$$;

REVOKE ALL
ON FUNCTION private.assert_registration_available(uuid)
FROM PUBLIC, anon, authenticated, service_role;

-- =====================================================
-- 5. Protect all new participant registrations
-- =====================================================

CREATE OR REPLACE FUNCTION private.guard_participant_registration()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    PERFORM private.assert_registration_available(
        NEW.edition_id
    );

    RETURN NEW;
END;
$$;

REVOKE ALL
ON FUNCTION private.guard_participant_registration()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER npcms_guard_participant_registration
BEFORE INSERT
ON public.participants
FOR EACH ROW
EXECUTE FUNCTION private.guard_participant_registration();

-- =====================================================
-- 6. Prevent moving existing participants between editions
-- =====================================================

CREATE OR REPLACE FUNCTION private.guard_participant_edition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF OLD.edition_id IS DISTINCT FROM NEW.edition_id THEN
        RAISE EXCEPTION
            'A participant cannot be transferred to another championship edition.'
            USING ERRCODE = '42501';
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL
ON FUNCTION private.guard_participant_edition()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER npcms_guard_participant_edition
BEFORE UPDATE OF edition_id
ON public.participants
FOR EACH ROW
EXECUTE FUNCTION private.guard_participant_edition();

-- =====================================================
-- 7. Prevent new import jobs when registration is closed
-- =====================================================

CREATE OR REPLACE FUNCTION private.guard_import_registration()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    PERFORM private.assert_registration_available(
        NEW.edition_id
    );

    RETURN NEW;
END;
$$;

REVOKE ALL
ON FUNCTION private.guard_import_registration()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER npcms_guard_import_registration
BEFORE INSERT
ON public.import_jobs
FOR EACH ROW
EXECUTE FUNCTION private.guard_import_registration();

-- Existing import jobs are preserved.
-- New participants inserted by existing import jobs must
-- still pass the participant registration trigger.

-- =====================================================
-- 8. Register championship audit events
-- =====================================================

INSERT INTO private.audit_event_definitions (
    action,
    module,
    resource_type,
    requires_state,
    requires_resource,
    allow_system_actor,
    allowed_outcomes,
    minimum_severity
)
VALUES
(
    'CHAMPIONSHIP_EDITION_CREATED',
    'SETTINGS',
    'championship_edition',
    false,
    true,
    false,
    ARRAY['SUCCESS']::public.audit_outcome[],
    'INFO'
),
(
    'CHAMPIONSHIP_EDITION_UPDATED',
    'SETTINGS',
    'championship_edition',
    false,
    true,
    false,
    ARRAY['SUCCESS']::public.audit_outcome[],
    'WARNING'
)
ON CONFLICT (action) DO NOTHING;

-- =====================================================
-- 9. Secure championship settings retrieval
-- =====================================================

CREATE OR REPLACE FUNCTION public.get_championship_settings()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_role public.admin_role;
    v_editions jsonb;
BEGIN
    v_role := private.current_admin_role();

    IF auth.uid() IS NULL OR v_role IS NULL THEN
        RAISE EXCEPTION 'Access denied.'
            USING ERRCODE = '42501';
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', e.id,
                'year', e.year,
                'name', e.name,
                'status', e.status,
                'isCurrent', e.is_current,
                'registrationEnabled', e.registration_enabled,
                'registrationOpensAt', e.registration_opens_at,
                'registrationClosesAt', e.registration_closes_at,
                'registrationAvailable',
                    private.is_registration_available(e.id),
                'version', e.version,
                'createdAt', e.created_at,
                'updatedAt', e.updated_at
            )
            ORDER BY e.year DESC
        ),
        '[]'::jsonb
    )
    INTO v_editions
    FROM public.championship_editions e;

    RETURN jsonb_build_object(
        'editions', v_editions,
        'canManage', v_role = 'SUPER_ADMIN',
        'serverTime', statement_timestamp()
    );
END;
$$;

-- =====================================================
-- 10. Secure championship creation
-- =====================================================

CREATE OR REPLACE FUNCTION public.create_championship_edition(
    p_year integer,
    p_name text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_edition public.championship_editions%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL
       OR private.current_admin_role()
          IS DISTINCT FROM 'SUPER_ADMIN'::public.admin_role
    THEN
        RAISE EXCEPTION 'Access denied.'
            USING ERRCODE = '42501';
    END IF;

    IF p_year IS NULL
       OR p_year < 2000
       OR p_year > 2100
       OR p_name IS NULL
       OR char_length(btrim(p_name)) < 3
       OR char_length(btrim(p_name)) > 120
    THEN
        RAISE EXCEPTION 'Invalid championship configuration.'
            USING ERRCODE = '22023';
    END IF;

    PERFORM pg_advisory_xact_lock(
        hashtextextended('npcms:championship-settings', 0)
    );

    INSERT INTO public.championship_editions (
        year,
        name,
        status,
        is_current,
        registration_enabled,
        updated_by
    )
    VALUES (
        p_year,
        btrim(p_name),
        'DRAFT',
        false,
        false,
        auth.uid()
    )
    RETURNING * INTO v_edition;

    PERFORM private.record_current_admin_audit_event(
        gen_random_uuid(),
        NULL,
        'SETTINGS',
        'CHAMPIONSHIP_EDITION_CREATED',
        'INFO',
        NULL,
        'championship_edition',
        v_edition.id,
        ARRAY[
            'year',
            'name',
            'status',
            'is_current',
            'registration_enabled'
        ]::text[],
        jsonb_build_object(
            'newStatus', 'DRAFT',
            'newVersion', v_edition.version
        )
    );

    RETURN public.get_championship_settings();
END;
$$;

-- =====================================================
-- 11. Secure championship configuration updates
-- =====================================================

CREATE OR REPLACE FUNCTION public.update_championship_edition(
    p_edition_id uuid,
    p_expected_version integer,
    p_name text,
    p_status public.championship_status,
    p_registration_enabled boolean,
    p_registration_opens_at timestamptz,
    p_registration_closes_at timestamptz,
    p_make_current boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_old public.championship_editions%ROWTYPE;
    v_new public.championship_editions%ROWTYPE;
    v_previous public.championship_editions%ROWTYPE;
    v_changed_fields text[];
    v_current boolean;
BEGIN
    IF auth.uid() IS NULL
       OR private.current_admin_role()
          IS DISTINCT FROM 'SUPER_ADMIN'::public.admin_role
    THEN
        RAISE EXCEPTION 'Access denied.'
            USING ERRCODE = '42501';
    END IF;

    IF p_edition_id IS NULL
       OR p_expected_version IS NULL
       OR p_expected_version < 1
       OR p_name IS NULL
       OR char_length(btrim(p_name)) < 3
       OR char_length(btrim(p_name)) > 120
       OR p_status IS NULL
       OR p_registration_enabled IS NULL
       OR p_make_current IS NULL
    THEN
        RAISE EXCEPTION 'Invalid championship settings.'
            USING ERRCODE = '22023';
    END IF;

    IF (p_registration_opens_at IS NULL)
       <> (p_registration_closes_at IS NULL)
    THEN
        RAISE EXCEPTION
            'Both registration dates must be provided together.'
            USING ERRCODE = '22023';
    END IF;

    IF p_registration_opens_at IS NOT NULL
       AND p_registration_closes_at <= p_registration_opens_at
    THEN
        RAISE EXCEPTION 'Invalid registration period.'
            USING ERRCODE = '22023';
    END IF;

    IF p_status = 'REGISTRATION_OPEN'
       AND p_registration_opens_at IS NULL
    THEN
        RAISE EXCEPTION
            'Registration dates are required before opening registration.'
            USING ERRCODE = '22023';
    END IF;

    PERFORM pg_advisory_xact_lock(
        hashtextextended('npcms:championship-settings', 0)
    );

    SELECT *
    INTO v_old
    FROM public.championship_editions
    WHERE id = p_edition_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Championship edition not found.'
            USING ERRCODE = '22023';
    END IF;

    IF v_old.version <> p_expected_version THEN
        RAISE EXCEPTION
            'Championship settings have changed. Refresh and try again.'
            USING ERRCODE = '55000';
    END IF;

    -- Archived editions are read-only.

    IF v_old.status = 'ARCHIVED' THEN
        RAISE EXCEPTION 'Archived editions cannot be modified.'
            USING ERRCODE = '55000';
    END IF;

    -- Validate lifecycle transitions.

    IF v_old.status IS DISTINCT FROM p_status
       AND NOT (
           (
               v_old.status = 'DRAFT'
               AND p_status IN ('REGISTRATION_OPEN', 'ARCHIVED')
           )
           OR (
               v_old.status = 'REGISTRATION_OPEN'
               AND p_status = 'REGISTRATION_CLOSED'
           )
           OR (
               v_old.status = 'REGISTRATION_CLOSED'
               AND p_status IN ('REGISTRATION_OPEN', 'COMPLETED')
           )
           OR (
               v_old.status = 'COMPLETED'
               AND p_status = 'ARCHIVED'
           )
       )
    THEN
        RAISE EXCEPTION 'Invalid championship status transition.'
            USING ERRCODE = '22023';
    END IF;

    v_current := v_old.is_current OR p_make_current;

    IF v_current AND p_status = 'ARCHIVED' THEN
        RAISE EXCEPTION
            'Select another current edition before archiving this edition.'
            USING ERRCODE = '55000';
    END IF;

    IF p_registration_enabled
       AND p_status <> 'REGISTRATION_OPEN'
    THEN
        RAISE EXCEPTION
            'Registration can only be enabled for an open edition.'
            USING ERRCODE = '22023';
    END IF;

    -- Close the previous current edition when switching.
    -- Its participant records and registration dates remain intact.

    IF p_make_current AND NOT v_old.is_current THEN
        SELECT *
        INTO v_previous
        FROM public.championship_editions
        WHERE is_current = true
          AND id <> p_edition_id
        FOR UPDATE;

        IF FOUND THEN
            UPDATE public.championship_editions
            SET
                is_current = false,
                registration_enabled = false,
                status = CASE
                    WHEN status = 'REGISTRATION_OPEN'
                    THEN 'REGISTRATION_CLOSED'::public.championship_status
                    ELSE status
                END,
                version = version + 1,
                updated_by = auth.uid()
            WHERE id = v_previous.id;

            PERFORM private.record_current_admin_audit_event(
                gen_random_uuid(),
                NULL,
                'SETTINGS',
                'CHAMPIONSHIP_EDITION_UPDATED',
                'WARNING',
                NULL,
                'championship_edition',
                v_previous.id,
                ARRAY['is_current']
                || CASE
                    WHEN v_previous.registration_enabled
                    THEN ARRAY['registration_enabled']
                    ELSE ARRAY[]::text[]
                END
                || CASE
                    WHEN v_previous.status = 'REGISTRATION_OPEN'
                    THEN ARRAY['status']
                    ELSE ARRAY[]::text[]
                END,
                jsonb_build_object(
                    'previousVersion', v_previous.version,
                    'newVersion', v_previous.version + 1
                )
            );
        END IF;
    END IF;

    v_changed_fields := array_remove(
        ARRAY[
            CASE WHEN v_old.name IS DISTINCT FROM btrim(p_name)
                THEN 'name' END,
            CASE WHEN v_old.status IS DISTINCT FROM p_status
                THEN 'status' END,
            CASE WHEN v_old.registration_enabled
                IS DISTINCT FROM p_registration_enabled
                THEN 'registration_enabled' END,
            CASE WHEN v_old.registration_opens_at
                IS DISTINCT FROM p_registration_opens_at
                THEN 'registration_opens_at' END,
            CASE WHEN v_old.registration_closes_at
                IS DISTINCT FROM p_registration_closes_at
                THEN 'registration_closes_at' END,
            CASE WHEN v_old.is_current IS DISTINCT FROM v_current
                THEN 'is_current' END
        ]::text[],
        NULL
    );

    IF cardinality(v_changed_fields) = 0 THEN
        RETURN public.get_championship_settings();
    END IF;

    UPDATE public.championship_editions
    SET
        name = btrim(p_name),
        status = p_status,
        registration_enabled = p_registration_enabled,
        registration_opens_at = p_registration_opens_at,
        registration_closes_at = p_registration_closes_at,
        is_current = v_current,
        version = version + 1,
        updated_by = auth.uid()
    WHERE id = p_edition_id
    RETURNING * INTO v_new;

    PERFORM private.record_current_admin_audit_event(
        gen_random_uuid(),
        NULL,
        'SETTINGS',
        'CHAMPIONSHIP_EDITION_UPDATED',
        'WARNING',
        NULL,
        'championship_edition',
        v_new.id,
        v_changed_fields,
        jsonb_build_object(
            'previousVersion', v_old.version,
            'newVersion', v_new.version,
            'previousStatus', v_old.status,
            'newStatus', v_new.status
        )
    );

    RETURN public.get_championship_settings();
END;
$$;

-- =====================================================
-- 12. Restrict RPC execution
-- =====================================================

REVOKE ALL
ON FUNCTION public.get_championship_settings()
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE
ON FUNCTION public.get_championship_settings()
TO authenticated;

REVOKE ALL
ON FUNCTION public.create_championship_edition(integer, text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE
ON FUNCTION public.create_championship_edition(integer, text)
TO authenticated;

REVOKE ALL
ON FUNCTION public.update_championship_edition(
    uuid,
    integer,
    text,
    public.championship_status,
    boolean,
    timestamptz,
    timestamptz,
    boolean
)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE
ON FUNCTION public.update_championship_edition(
    uuid,
    integer,
    text,
    public.championship_status,
    boolean,
    timestamptz,
    timestamptz,
    boolean
)
TO authenticated;

COMMIT;