
-- =========================================================
-- NPCMS: Save multiple participant sport entries
-- =========================================================


create or replace function private.save_participant_sport_entries(
  p_participant_id uuid,
  p_state_id uuid,
  p_edition_id uuid,
  p_entries jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry jsonb;
  v_sport_id uuid;
  v_event_id uuid;
  v_attributes jsonb;
begin

  if auth.uid() is null
    or not private.can_access_state(p_state_id)
  then
    raise exception 'Unauthorized sport registration.'
      using errcode = '42501';
  end if;

  -- Validate that the supplied value is an array.

  if p_entries is null
    or jsonb_typeof(p_entries) <> 'array'
  then
    raise exception 'Invalid sport registration list.'
      using errcode = '22023';
  end if;

  if jsonb_array_length(p_entries) = 0 then
    raise exception 'Select at least one sport.'
      using errcode = '22023';
  end if;

  -- Confirm participant jurisdiction.

  perform 1
  from public.participants
  where id = p_participant_id
    and state_id = p_state_id
    and edition_id = p_edition_id
    and deleted_at is null;

  if not found then
    raise exception 'Participant unavailable.'
      using errcode = '42501';
  end if;

  -- Replace entries atomically.

  delete from public.participant_sport_entries
  where participant_id = p_participant_id;

  for v_entry in
    select value
    from jsonb_array_elements(p_entries)
  loop

    if jsonb_typeof(v_entry) <> 'object' then
      raise exception 'Invalid sport entry.'
        using errcode = '22023';
    end if;

    v_sport_id :=
      nullif(v_entry->>'sportId', '')::uuid;

    v_event_id :=
      nullif(v_entry->>'eventId', '')::uuid;

    v_attributes :=
      coalesce(
        v_entry->'attributes',
        '{}'::jsonb
      );

    if v_sport_id is null then
      raise exception 'A valid sport is required.'
        using errcode = '22023';
    end if;

    if jsonb_typeof(v_attributes) <> 'object'
      or pg_column_size(v_attributes) > 16384
    then
      raise exception 'Invalid sport attributes.'
        using errcode = '22023';
    end if;

    if not exists (
      select 1
      from public.sports
      where id = v_sport_id
        and is_active = true
    ) then
      raise exception 'Selected sport is unavailable.'
        using errcode = '22023';
    end if;

    if v_event_id is not null and not exists (
      select 1
      from public.championship_events
      where id = v_event_id
        and edition_id = p_edition_id
        and sport_id = v_sport_id
        and is_active = true
    ) then
      raise exception 'Selected championship event is invalid.'
        using errcode = '22023';
    end if;

    insert into public.participant_sport_entries (
      participant_id,
      state_id,
      edition_id,
      sport_id,
      event_id,
      registration_attributes,
      created_by
    )
    values (
      p_participant_id,
      p_state_id,
      p_edition_id,
      v_sport_id,
      v_event_id,
      v_attributes,
      auth.uid()
    );

  end loop;

end;
$$;

revoke all on function
  private.save_participant_sport_entries(
    uuid, uuid, uuid, jsonb
  )
from public, anon, authenticated;


revoke all on function
  private.save_participant_sport_entries(
    uuid, uuid, uuid, jsonb
  )
from public, anon, authenticated;


-- =========================================================
-- NPCMS: New participant registration
-- =========================================================

create or replace function public.register_participant(
  p_edition_id uuid,
  p_state_id uuid,
  p_school_id uuid,
  p_personal jsonb,
  p_sports jsonb
)
returns public.participants
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_participant public.participants;

  v_registration_id text;

  v_measurements jsonb;
  v_entries jsonb;

  v_sport_id uuid;

  v_entry jsonb;
  v_is_legacy boolean := false;

begin

  if auth.uid() is null
    or not private.can_access_state(p_state_id)
  then
    raise exception 'Unauthorized registration.'
      using errcode = '42501';
  end if;

  -- Require NIN for new registrations.

  if coalesce(p_personal->>'nin', '') !~ '^[0-9]{11}$' then
    raise exception 'NIN must contain exactly 11 digits.'
      using errcode = '22023';
  end if;

  -- Confirm registration is open.

  perform 1
  from public.championship_editions
  where id = p_edition_id
    and is_current = true
    and status = 'REGISTRATION_OPEN'
    and (
      registration_opens_at is null
      or registration_opens_at <= now()
    )
    and (
      registration_closes_at is null
      or registration_closes_at > now()
    )
  for share;

  if not found then
    raise exception 'Registration is closed.'
      using errcode = '55000';
  end if;

  -- Lock the school against concurrent archiving.

  perform 1
  from public.schools
  where id = p_school_id
    and state_id = p_state_id
    and deleted_at is null
  for share;

  if not found then
    raise exception 'Invalid or archived school.'
      using errcode = '22023';
  end if;

  if (p_personal->>'dateOfBirth')::date >= current_date then
    raise exception 'Invalid date of birth.'
      using errcode = '22023';
  end if;

  if (p_personal->>'yearAdmitted')::integer
    > extract(year from current_date)
  then
    raise exception 'Invalid admission year.'
      using errcode = '22023';
  end if;

  -- Prepare sport registrations.
  -- Old football payload remains supported temporarily.

  v_entries := p_sports->'entries';

  if v_entries is null
    and p_sports ? 'position'
  then

    select id
    into v_sport_id
    from public.sports
    where code = 'FOOTBALL'
      and is_active = true;

    if not found then
      raise exception 'Football compatibility entry unavailable.'
        using errcode = '22023';
    end if;

    v_entries := jsonb_build_array(
      jsonb_build_object(
        'sportId', v_sport_id,
        'eventId', null,
        'attributes', jsonb_build_object(
          'position', p_sports->>'position',
          'jerseyNumber', p_sports->>'jerseyNumber'
        )
      )
    );

    v_is_legacy := true;

  end if;

  -- Registration number is still generated atomically.

  v_registration_id :=
    private.generate_participant_id(
      p_edition_id,
      p_state_id
    );

  insert into public.participants (
    registration_id,
    edition_id,
    state_id,
    school_id,
    surname,
    first_name,
    other_names,
    nickname,
    date_of_birth,
    gender,
    nationality,
    place_of_birth,
    email,
    phone,
    admission_number,
    year_admitted,
    hobbies,
    created_by,
    updated_by
  )
  values (
    v_registration_id,
    p_edition_id,
    p_state_id,
    p_school_id,
    btrim(p_personal->>'surname'),
    btrim(p_personal->>'firstName'),
    nullif(btrim(p_personal->>'otherNames'), ''),
    nullif(btrim(p_personal->>'nickname'), ''),
    (p_personal->>'dateOfBirth')::date,
    (p_personal->>'gender')::public.participant_gender,
    btrim(p_personal->>'nationality'),
    btrim(p_personal->>'placeOfBirth'),
    nullif(lower(btrim(p_personal->>'email')), ''),
    nullif(btrim(p_personal->>'phone'), ''),
    btrim(p_personal->>'admissionNumber'),
    (p_personal->>'yearAdmitted')::integer,
    nullif(btrim(p_personal->>'hobbies'), ''),
    auth.uid(),
    auth.uid()
  )
  returning * into v_participant;

  -- Store NIN securely.
  -- Failure rolls back the entire registration.

  perform private.store_participant_nin(
    v_participant.id,
    btrim(p_personal->>'nin')
  );

  -- Extract physical measurements.

  v_measurements :=
    coalesce(
      p_sports->'measurements',
      p_sports
    );

  if
    nullif(v_measurements->>'height', '') is not null
    or nullif(v_measurements->>'weight', '') is not null
    or nullif(v_measurements->>'shoeSize', '') is not null
    or nullif(v_measurements->>'shirtSize', '') is not null
  then

    insert into public.participant_measurements (
      participant_id,
      state_id,
      height_cm,
      weight_kg,
      shoe_size,
      shirt_size
    )
    values (
      v_participant.id,
      p_state_id,
      nullif(v_measurements->>'height', '')::numeric,
      nullif(v_measurements->>'weight', '')::numeric,
      nullif(btrim(v_measurements->>'shoeSize'), ''),
      nullif(v_measurements->>'shirtSize', '')::public.shirt_size
    );

  end if;

  -- Save all sport registrations.

  perform private.save_participant_sport_entries(
    v_participant.id,
    p_state_id,
    p_edition_id,
    v_entries
  );

  -- Temporary backward compatibility for existing football tests.

  if v_is_legacy then

    insert into public.participant_sports (
      participant_id,
      state_id,
      height_cm,
      weight_kg,
      shoe_size,
      shirt_size,
      position,
      jersey_number
    )
    values (
      v_participant.id,
      p_state_id,
      (p_sports->>'height')::numeric,
      (p_sports->>'weight')::numeric,
      btrim(p_sports->>'shoeSize'),
      (p_sports->>'shirtSize')::public.shirt_size,
      (p_sports->>'position')::public.playing_position,
      (p_sports->>'jerseyNumber')::integer
    );

  end if;

  return v_participant;

end;
$$;


revoke all on function public.register_participant(
  uuid, uuid, uuid, jsonb, jsonb
)
from public, anon, authenticated;

grant execute on function public.register_participant(
  uuid, uuid, uuid, jsonb, jsonb
)
to authenticated;


-- =========================================================
-- NPCMS: Update participant registration
-- =========================================================

create or replace function public.update_participant(
  p_participant_id uuid,
  p_school_id uuid,
  p_personal jsonb,
  p_sports jsonb
)
returns public.participants
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_participant public.participants;

  v_measurements jsonb;
  v_entries jsonb;

  v_sport_id uuid;

  v_is_legacy boolean := false;

begin

  select *
  into v_participant
  from public.participants
  where id = p_participant_id
    and deleted_at is null
    and private.can_access_state(state_id)
  for update;

  if not found then
    raise exception 'Participant unavailable.'
      using errcode = '42501';
  end if;

  perform 1
  from public.schools
  where id = p_school_id
    and state_id = v_participant.state_id
    and deleted_at is null
  for share;

  if not found then
    raise exception 'Invalid school assignment.'
      using errcode = '22023';
  end if;

  if (p_personal->>'dateOfBirth')::date >= current_date
    or (p_personal->>'yearAdmitted')::integer
      > extract(year from current_date)
  then
    raise exception 'Invalid registration dates.'
      using errcode = '22023';
  end if;

  update public.participants
  set
    school_id = p_school_id,
    surname = btrim(p_personal->>'surname'),
    first_name = btrim(p_personal->>'firstName'),
    other_names = nullif(btrim(p_personal->>'otherNames'), ''),
    nickname = nullif(btrim(p_personal->>'nickname'), ''),
    date_of_birth = (p_personal->>'dateOfBirth')::date,
    gender = (p_personal->>'gender')::public.participant_gender,
    nationality = btrim(p_personal->>'nationality'),
    place_of_birth = btrim(p_personal->>'placeOfBirth'),
    email = nullif(lower(btrim(p_personal->>'email')), ''),
    phone = nullif(btrim(p_personal->>'phone'), ''),
    admission_number = btrim(p_personal->>'admissionNumber'),
    year_admitted = (p_personal->>'yearAdmitted')::integer,
    hobbies = nullif(btrim(p_personal->>'hobbies'), ''),

    verification_status = 'PENDING',
    verification_remarks =
      'Participant information updated. Review required.',

    verified_at = null,
    verified_by = null,

    updated_by = auth.uid(),
    updated_at = now()

  where id = p_participant_id

  returning * into v_participant;

  -- An empty NIN means retain the existing protected value.
  -- A supplied NIN replaces it securely.

  if nullif(btrim(p_personal->>'nin'), '') is not null then

    perform private.store_participant_nin(
      p_participant_id,
      btrim(p_personal->>'nin')
    );

  end if;

  -- Update general measurements.

  v_measurements :=
    coalesce(
      p_sports->'measurements',
      p_sports
    );

  if
    nullif(v_measurements->>'height', '') is not null
    or nullif(v_measurements->>'weight', '') is not null
    or nullif(v_measurements->>'shoeSize', '') is not null
    or nullif(v_measurements->>'shirtSize', '') is not null
  then

    insert into public.participant_measurements (
      participant_id,
      state_id,
      height_cm,
      weight_kg,
      shoe_size,
      shirt_size
    )
    values (
      p_participant_id,
      v_participant.state_id,
      nullif(v_measurements->>'height', '')::numeric,
      nullif(v_measurements->>'weight', '')::numeric,
      nullif(btrim(v_measurements->>'shoeSize'), ''),
      nullif(v_measurements->>'shirtSize', '')::public.shirt_size
    )

    on conflict (participant_id)
    do update set
      height_cm = excluded.height_cm,
      weight_kg = excluded.weight_kg,
      shoe_size = excluded.shoe_size,
      shirt_size = excluded.shirt_size,
      updated_at = now();

  end if;

  -- Replace entries when supplied.
  -- Retain existing entries when no sport payload is supplied.

  v_entries := p_sports->'entries';

  if v_entries is null and p_sports ? 'position' then

    select id
    into v_sport_id
    from public.sports
    where code = 'FOOTBALL'
      and is_active = true;

    if not found then
      raise exception 'Football compatibility entry unavailable.'
        using errcode = '22023';
    end if;

    v_entries := jsonb_build_array(
      jsonb_build_object(
        'sportId', v_sport_id,
        'eventId', null,
        'attributes', jsonb_build_object(
          'position', p_sports->>'position',
          'jerseyNumber', p_sports->>'jerseyNumber'
        )
      )
    );

    v_is_legacy := true;

  end if;

  if v_entries is not null then

    perform private.save_participant_sport_entries(
      p_participant_id,
      v_participant.state_id,
      v_participant.edition_id,
      v_entries
    );

  end if;

  -- Temporary legacy football compatibility.

  if v_is_legacy then

    insert into public.participant_sports (
      participant_id,
      state_id,
      height_cm,
      weight_kg,
      shoe_size,
      shirt_size,
      position,
      jersey_number
    )
    values (
      p_participant_id,
      v_participant.state_id,
      (p_sports->>'height')::numeric,
      (p_sports->>'weight')::numeric,
      btrim(p_sports->>'shoeSize'),
      (p_sports->>'shirtSize')::public.shirt_size,
      (p_sports->>'position')::public.playing_position,
      (p_sports->>'jerseyNumber')::integer
    )

    on conflict (participant_id)
    do update set
      height_cm = excluded.height_cm,
      weight_kg = excluded.weight_kg,
      shoe_size = excluded.shoe_size,
      shirt_size = excluded.shirt_size,
      position = excluded.position,
      jersey_number = excluded.jersey_number,
      updated_at = now();

  end if;

  return v_participant;

end;
$$;


revoke all on function public.update_participant(
  uuid, uuid, jsonb, jsonb
)
from public, anon, authenticated;

grant execute on function public.update_participant(
  uuid, uuid, jsonb, jsonb
)
to authenticated;


