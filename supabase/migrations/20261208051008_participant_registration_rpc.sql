create table private.participant_registration_counters (
  edition_id uuid not null
    references public.championship_editions(id)
    on delete restrict,

  state_id uuid not null
    references public.states(id)
    on delete restrict,

  last_number bigint not null default 0,

  primary key (edition_id, state_id),

  constraint participant_counter_valid
    check (last_number >= 0)
);

alter table private.participant_registration_counters
enable row level security;

revoke all on table
  private.participant_registration_counters
from public, anon, authenticated;

create or replace function private.generate_participant_id(
  p_edition_id uuid,
  p_state_id uuid
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_year integer;
  v_state_code text;
  v_number bigint;
begin

  if not private.can_access_state(p_state_id) then
    raise exception 'Unauthorized state.'
      using errcode = '42501';
  end if;

  select year
  into v_year
  from public.championship_editions
  where id = p_edition_id;

  if not found then
    raise exception 'Invalid championship edition.'
      using errcode = '22023';
  end if;

  select code
  into v_state_code
  from public.states
  where id = p_state_id
    and is_active = true;

  if not found then
    raise exception 'Invalid or inactive state.'
      using errcode = '22023';
  end if;

  insert into private.participant_registration_counters (
    edition_id,
    state_id,
    last_number
  )
  values (
    p_edition_id,
    p_state_id,
    1
  )

  on conflict (edition_id, state_id)
  do update
  set last_number =
    private.participant_registration_counters.last_number + 1

  returning last_number into v_number;

  return
    'NPC-' ||
    v_year::text ||
    '-' ||
    v_state_code ||
    '-' ||
    lpad(
      v_number::text,
      greatest(
        6,
        char_length(v_number::text)
      ),
      '0'
    );

end;
$$;

revoke all on function
  private.generate_participant_id(uuid, uuid)
from public, anon, authenticated;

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
begin

  if auth.uid() is null
    or not private.can_access_state(p_state_id)
  then
    raise exception 'Unauthorized registration.'
      using errcode = '42501';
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

  if (p_personal->>'dateOfBirth')::date
    >= current_date
  then
    raise exception 'Invalid date of birth.'
      using errcode = '22023';
  end if;

  if (p_personal->>'yearAdmitted')::integer
    > extract(year from current_date)
  then
    raise exception 'Invalid admission year.'
      using errcode = '22023';
  end if;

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

  if (p_personal->>'dateOfBirth')::date
    >= current_date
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
    other_names =
      nullif(btrim(p_personal->>'otherNames'), ''),
    nickname =
      nullif(btrim(p_personal->>'nickname'), ''),
    date_of_birth =
      (p_personal->>'dateOfBirth')::date,
    gender =
      (p_personal->>'gender')::public.participant_gender,
    nationality =
      btrim(p_personal->>'nationality'),
    place_of_birth =
      btrim(p_personal->>'placeOfBirth'),
    email =
      nullif(lower(btrim(p_personal->>'email')), ''),
    phone =
      nullif(btrim(p_personal->>'phone'), ''),
    admission_number =
      btrim(p_personal->>'admissionNumber'),
    year_admitted =
      (p_personal->>'yearAdmitted')::integer,
    hobbies =
      nullif(btrim(p_personal->>'hobbies'), ''),

    verification_status = 'PENDING',
    verification_remarks =
      'Participant information updated. Review required.',

    verified_at = null,
    verified_by = null,

    updated_by = auth.uid(),
    updated_at = now()

  where id = p_participant_id

  returning * into v_participant;

  update public.participant_sports
  set
    height_cm = (p_sports->>'height')::numeric,
    weight_kg = (p_sports->>'weight')::numeric,
    shoe_size = btrim(p_sports->>'shoeSize'),
    shirt_size =
      (p_sports->>'shirtSize')::public.shirt_size,
    position =
      (p_sports->>'position')::public.playing_position,
    jersey_number =
      (p_sports->>'jerseyNumber')::integer,
    updated_at = now()

  where participant_id = p_participant_id;

  if not found then
    raise exception 'Sports information unavailable.'
      using errcode = '55000';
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

create or replace function public.archive_participant(
  p_participant_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin

  update public.participants
  set
    deleted_at = now(),
    deleted_by = auth.uid(),

    verification_status = 'PENDING',
    verification_remarks = 'Participant archived.',

    verified_at = null,
    verified_by = null,

    updated_at = now(),
    updated_by = auth.uid()

  where id = p_participant_id
    and deleted_at is null
    and private.can_access_state(state_id)

  returning id into v_id;

  if not found then
    raise exception 'Participant unavailable.'
      using errcode = '42501';
  end if;

  return v_id;

end;
$$;

revoke all on function public.archive_participant(uuid)
from public, anon, authenticated;

grant execute on function public.archive_participant(uuid)
to authenticated;

