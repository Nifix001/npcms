
begin;

-- =========================================================
-- Validate configurable sport/event registration fields.
-- Supported types: text, number, select, date, boolean.
-- =========================================================

create or replace function private.is_valid_registration_fields(
  p_fields jsonb
)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_field jsonb;
  v_key text;
  v_type text;
  v_keys text[] := array[]::text[];
begin
  if p_fields is null
    or jsonb_typeof(p_fields) <> 'array'
    then
    return false;
    end if;

    if pg_column_size(p_fields) > 16384
    or jsonb_array_length(p_fields) > 30
    then
    return false;
    end if;

  for v_field in
    select value
    from jsonb_array_elements(p_fields)
  loop
    if jsonb_typeof(v_field) <> 'object' then
      return false;
    end if;

    v_key := v_field->>'key';
    v_type := v_field->>'type';

    if coalesce(v_key, '') !~ '^[a-z][a-z0-9_]{0,39}$'
      or coalesce(btrim(v_field->>'label'), '') = ''
      or length(v_field->>'label') > 80
      or coalesce(v_type, '') not in (
        'text',
        'number',
        'select',
        'date',
        'boolean'
        )
    then
      return false;
    end if;

    if v_key = any(v_keys) then
      return false;
    end if;

    v_keys := array_append(v_keys, v_key);

    if v_field ? 'required'
      and jsonb_typeof(v_field->'required') <> 'boolean'
    then
      return false;
    end if;

    if v_type = 'select' then
      if not (v_field ? 'options')
        or jsonb_typeof(v_field->'options') <> 'array'
        or jsonb_array_length(v_field->'options') < 1
        or jsonb_array_length(v_field->'options') > 50
      then
        return false;
      end if;

      if exists (
        select 1
        from jsonb_array_elements(v_field->'options') as option(value)
        where jsonb_typeof(option.value) <> 'string'
          or coalesce(btrim(option.value #>> '{}'), '') = ''
      ) then
        return false;
      end if;
    elsif v_field ? 'options' then
      return false;
    end if;
  end loop;

  return true;
end;
$$;

revoke all on function private.is_valid_registration_fields(jsonb)
from public, anon, authenticated;


-- =========================================================
-- National administrators can view inactive catalogue rows.
-- State administrators can view active rows only.
-- =========================================================

drop policy if exists "Administrators view active sports"
on public.sports;

create policy "Administrators view sports catalogue"
on public.sports
for select
to authenticated
using (
  is_active = true
  or private.is_national_admin()
);


drop policy if exists "Administrators view active championship events"
on public.championship_events;

create policy "Administrators view championship events catalogue"
on public.championship_events
for select
to authenticated
using (
  is_active = true
  or private.is_national_admin()
);


-- =========================================================
-- Create sport
-- =========================================================

create or replace function public.admin_create_sport(
  p_code text,
  p_name text,
  p_description text,
  p_sport_format text,
  p_registration_fields jsonb
)
returns public.sports
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sport public.sports;
  v_code text;
  v_name text;
begin
  if auth.uid() is null
    or not private.is_national_admin()
  then
    raise exception 'National administrator access required.'
      using errcode = '42501';
  end if;

  v_code := upper(btrim(coalesce(p_code, '')));
  v_name := btrim(coalesce(p_name, ''));

  if v_code !~ '^[A-Z0-9_]{2,40}$'
    or length(v_name) not between 2 and 100
    or coalesce(p_sport_format, '') not in (
        'INDIVIDUAL',
        'TEAM',
        'BOTH'
    )
    or coalesce(length(p_description), 0) > 500
    or not private.is_valid_registration_fields(p_registration_fields)
  then
    raise exception 'Invalid sport details or registration fields.'
      using errcode = '22023';
  end if;

  insert into public.sports (
    code,
    name,
    description,
    sport_format,
    registration_fields
  )
  values (
    v_code,
    v_name,
    nullif(btrim(p_description), ''),
    p_sport_format,
    p_registration_fields
  )
  returning * into v_sport;

  return v_sport;
end;
$$;


-- =========================================================
-- Update sport and activation status
-- =========================================================

create or replace function public.admin_update_sport(
  p_sport_id uuid,
  p_code text,
  p_name text,
  p_description text,
  p_sport_format text,
  p_registration_fields jsonb,
  p_is_active boolean
)
returns public.sports
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sport public.sports;
  v_code text;
  v_name text;
begin
  if auth.uid() is null
    or not private.is_national_admin()
  then
    raise exception 'National administrator access required.'
      using errcode = '42501';
  end if;

  v_code := upper(btrim(coalesce(p_code, '')));
  v_name := btrim(coalesce(p_name, ''));

  if v_code !~ '^[A-Z0-9_]{2,40}$'
    or length(v_name) not between 2 and 100
    or coalesce(p_sport_format, '') not in (
        'INDIVIDUAL',
        'TEAM',
        'BOTH'
    )
    or coalesce(length(p_description), 0) > 500
    or not private.is_valid_registration_fields(p_registration_fields)
    or p_is_active is null
  then
    raise exception 'Invalid sport details or registration fields.'
      using errcode = '22023';
  end if;

  update public.sports
  set
    code = v_code,
    name = v_name,
    description = nullif(btrim(p_description), ''),
    sport_format = p_sport_format,
    registration_fields = p_registration_fields,
    is_active = p_is_active,
    updated_at = now()
  where id = p_sport_id
  returning * into v_sport;

  if not found then
    raise exception 'Sport not found.'
      using errcode = 'P0002';
  end if;

  return v_sport;
end;
$$;


-- =========================================================
-- Create championship event
-- =========================================================

create or replace function public.admin_create_championship_event(
  p_edition_id uuid,
  p_sport_id uuid,
  p_event_code text,
  p_name text,
  p_discipline text,
  p_age_category text,
  p_gender_category text,
  p_registration_fields jsonb
)
returns public.championship_events
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.championship_events;
  v_code text;
  v_name text;
  v_gender text;
begin
  if auth.uid() is null
    or not private.is_national_admin()
  then
    raise exception 'National administrator access required.'
      using errcode = '42501';
  end if;

  v_code := upper(btrim(coalesce(p_event_code, '')));
  v_name := btrim(coalesce(p_name, ''));
  v_gender := upper(btrim(coalesce(p_gender_category, '')));

  if v_code !~ '^[A-Z0-9_]{2,40}$'
    or length(v_name) not between 2 and 150
    or coalesce(v_gender, '') not in (
        'MALE',
        'FEMALE',
        'MIXED'
    )
    or coalesce(length(p_discipline), 0) > 100
    or coalesce(length(p_age_category), 0) > 80
    or not private.is_valid_registration_fields(p_registration_fields)
  then
    raise exception 'Invalid championship event details.'
      using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.championship_editions
    where id = p_edition_id
  ) then
    raise exception 'Championship edition not found.'
      using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.sports
    where id = p_sport_id
      and is_active = true
  ) then
    raise exception 'Active sport not found.'
      using errcode = '22023';
  end if;

  insert into public.championship_events (
    edition_id,
    sport_id,
    event_code,
    name,
    discipline,
    age_category,
    gender_category,
    registration_fields
  )
  values (
    p_edition_id,
    p_sport_id,
    v_code,
    v_name,
    nullif(btrim(p_discipline), ''),
    nullif(btrim(p_age_category), ''),
    v_gender,
    p_registration_fields
  )
  returning * into v_event;

  return v_event;
end;
$$;


-- =========================================================
-- Update championship event and activation status.
-- Edition and sport associations remain immutable.
-- =========================================================

create or replace function public.admin_update_championship_event(
  p_event_id uuid,
  p_event_code text,
  p_name text,
  p_discipline text,
  p_age_category text,
  p_gender_category text,
  p_registration_fields jsonb,
  p_is_active boolean
)
returns public.championship_events
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.championship_events;
  v_code text;
  v_name text;
  v_gender text;
begin
  if auth.uid() is null
    or not private.is_national_admin()
  then
    raise exception 'National administrator access required.'
      using errcode = '42501';
  end if;

  v_code := upper(btrim(coalesce(p_event_code, '')));
  v_name := btrim(coalesce(p_name, ''));
  v_gender := upper(btrim(coalesce(p_gender_category, '')));

  if v_code !~ '^[A-Z0-9_]{2,40}$'
    or length(v_name) not between 2 and 150
    or coalesce(v_gender, '') not in (
        'MALE',
        'FEMALE',
        'MIXED'
    )
    or coalesce(length(p_discipline), 0) > 100
    or coalesce(length(p_age_category), 0) > 80
    or not private.is_valid_registration_fields(p_registration_fields)
    or p_is_active is null
  then
    raise exception 'Invalid championship event details.'
      using errcode = '22023';
  end if;

  update public.championship_events
  set
    event_code = v_code,
    name = v_name,
    discipline = nullif(btrim(p_discipline), ''),
    age_category = nullif(btrim(p_age_category), ''),
    gender_category = v_gender,
    registration_fields = p_registration_fields,
    is_active = p_is_active,
    updated_at = now()
  where id = p_event_id
  returning * into v_event;

  if not found then
    raise exception 'Championship event not found.'
      using errcode = 'P0002';
  end if;

  return v_event;
end;
$$;


-- =========================================================
-- Restrict RPC execution
-- =========================================================

revoke all on function public.admin_create_sport(
  text, text, text, text, jsonb
) from public, anon;

revoke all on function public.admin_update_sport(
  uuid, text, text, text, text, jsonb, boolean
) from public, anon;

revoke all on function public.admin_create_championship_event(
  uuid, uuid, text, text, text, text, text, jsonb
) from public, anon;

revoke all on function public.admin_update_championship_event(
  uuid, text, text, text, text, text, jsonb, boolean
) from public, anon;


grant execute on function public.admin_create_sport(
  text, text, text, text, jsonb
) to authenticated;

grant execute on function public.admin_update_sport(
  uuid, text, text, text, text, jsonb, boolean
) to authenticated;

grant execute on function public.admin_create_championship_event(
  uuid, uuid, text, text, text, text, text, jsonb
) to authenticated;

grant execute on function public.admin_update_championship_event(
  uuid, text, text, text, text, text, jsonb, boolean
) to authenticated;

commit;
