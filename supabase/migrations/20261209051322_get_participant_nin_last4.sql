-- Securely retrieve only the last four digits of a participant's NIN.

CREATE OR REPLACE FUNCTION public.get_participant_nin_last4(
  p_participant_id uuid
)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_state_id uuid;
  v_nin_last4 text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required'
      USING ERRCODE = '42501';
  END IF;

  SELECT p.state_id
  INTO v_state_id
  FROM public.participants p
  WHERE p.id = p_participant_id
    AND p.deleted_at IS NULL;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF NOT private.can_access_state(v_state_id) THEN
    RAISE EXCEPTION 'Not authorized to access this participant'
      USING ERRCODE = '42501';
  END IF;

  SELECT pi.nin_last4
  INTO v_nin_last4
  FROM private.participant_identity pi
  WHERE pi.participant_id = p_participant_id;

  RETURN v_nin_last4;
END;
$$;

REVOKE ALL ON FUNCTION public.get_participant_nin_last4(uuid)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_participant_nin_last4(uuid)
TO authenticated;