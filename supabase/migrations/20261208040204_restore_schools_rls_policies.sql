
-- =====================================================
-- NPCMS
-- Phase 3.4.1
-- Restore Schools Row Level Security Policies
-- =====================================================

-- Ensure authenticated users can evaluate the
-- existing state authorization helper.

GRANT USAGE ON SCHEMA private TO authenticated;

GRANT EXECUTE ON FUNCTION
  private.can_access_state(uuid)
TO authenticated;


-- Ensure RLS remains enabled.

ALTER TABLE public.schools
ENABLE ROW LEVEL SECURITY;


-- Remove policies if they already exist.
-- This makes the migration safe to reapply.

DROP POLICY IF EXISTS
  "Administrators can view authorized schools"
ON public.schools;

DROP POLICY IF EXISTS
  "Administrators can register authorized schools"
ON public.schools;

DROP POLICY IF EXISTS
  "Administrators can update authorized schools"
ON public.schools;


-- =====================================================
-- 1. SELECT POLICY
-- =====================================================

CREATE POLICY
  "Administrators can view authorized schools"
ON public.schools
FOR SELECT
TO authenticated
USING (
  private.can_access_state(state_id)
);


-- =====================================================
-- 2. INSERT POLICY
-- =====================================================

CREATE POLICY
  "Administrators can register authorized schools"
ON public.schools
FOR INSERT
TO authenticated
WITH CHECK (
  private.can_access_state(state_id)

  AND created_by = (SELECT auth.uid())

  AND updated_by = (SELECT auth.uid())

  AND deleted_at IS NULL

  AND deleted_by IS NULL
);


-- =====================================================
-- 3. UPDATE POLICY
-- =====================================================

CREATE POLICY
  "Administrators can update authorized schools"
ON public.schools
FOR UPDATE
TO authenticated
USING (
  private.can_access_state(state_id)

  AND deleted_at IS NULL
)
WITH CHECK (
  private.can_access_state(state_id)

  AND updated_by = (SELECT auth.uid())

  AND (
    deleted_at IS NULL
    OR deleted_by = (SELECT auth.uid())
  )
);


-- =====================================================
-- 4. PREVENT PERMANENT DELETION
-- =====================================================

REVOKE DELETE, TRUNCATE
ON public.schools
FROM PUBLIC, anon, authenticated;
