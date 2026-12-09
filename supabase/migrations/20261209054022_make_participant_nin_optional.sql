DO $migration$
DECLARE
  v_definition text;

  v_old_validation text := $old$
  if coalesce(p_personal->>'nin', '') !~ '^[0-9]{11}$' then
    raise exception 'NIN must contain exactly 11 digits.'
      using errcode = '22023';
  end if;
$old$;

  v_new_validation text := $new$
  if nullif(btrim(coalesce(p_personal->>'nin', '')), '') is not null
    and btrim(p_personal->>'nin') !~ '^[0-9]{11}$'
  then
    raise exception 'NIN must contain exactly 11 digits.'
      using errcode = '22023';
  end if;
$new$;

  v_old_storage text := $old$
  perform private.store_participant_nin(
    v_participant.id,
    btrim(p_personal->>'nin')
  );
$old$;

  v_new_storage text := $new$
  if nullif(btrim(coalesce(p_personal->>'nin', '')), '') is not null then
    perform private.store_participant_nin(
      v_participant.id,
      btrim(p_personal->>'nin')
    );
  end if;
$new$;

BEGIN
  SELECT pg_get_functiondef(
    'public.register_participant(uuid,uuid,uuid,jsonb,jsonb)'::regprocedure
  )
  INTO v_definition;

  IF position(v_old_validation IN v_definition) = 0 THEN
    RAISE EXCEPTION
      'Expected NIN validation block was not found. Migration cancelled.';
  END IF;

  IF position(v_old_storage IN v_definition) = 0 THEN
    RAISE EXCEPTION
      'Expected NIN storage block was not found. Migration cancelled.';
  END IF;

  v_definition := replace(
    v_definition,
    v_old_validation,
    v_new_validation
  );

  v_definition := replace(
    v_definition,
    v_old_storage,
    v_new_storage
  );

  EXECUTE v_definition;
END;
$migration$;