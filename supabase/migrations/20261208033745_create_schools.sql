create type public.school_type as enum (
  'PUBLIC',
  'PRIVATE'
);

create table private.school_code_counters (
  state_id uuid primary key
    references public.states(id)
    on delete restrict,

  last_number bigint not null default 0,

  constraint school_counter_positive
    check (last_number >= 0)
);

alter table private.school_code_counters
enable row level security;

revoke all on table private.school_code_counters
from public, anon, authenticated;

create table public.schools (
  id uuid primary key
    default gen_random_uuid(),

  state_id uuid not null
    references public.states(id)
    on delete restrict,

  school_code text not null unique,

  name text not null,

  lga text not null,

  address text not null,

  school_type public.school_type
    not null default 'PUBLIC',

  principal_name text,

  contact_person text,

  phone text,

  email text,

  created_by uuid not null
    references public.profiles(id)
    on delete restrict,

  updated_by uuid not null
    references public.profiles(id)
    on delete restrict,

  created_at timestamptz
    not null default now(),

  updated_at timestamptz
    not null default now(),

  deleted_at timestamptz,

  deleted_by uuid
    references public.profiles(id)
    on delete restrict,

  -- Required for future composite foreign keys.
  constraint schools_id_state_unique
    unique (id, state_id),

  constraint schools_name_length
    check (
      char_length(btrim(name))
      between 3 and 200
    ),

  constraint schools_lga_length
    check (
      char_length(btrim(lga))
      between 2 and 100
    ),

  constraint schools_address_length
    check (
      char_length(btrim(address))
      between 5 and 500
    ),

  constraint schools_principal_name_length
    check (
      principal_name is null
      or char_length(principal_name) <= 150
    ),

  constraint schools_contact_person_length
    check (
      contact_person is null
      or char_length(contact_person) <= 150
    ),

  constraint schools_phone_format
    check (
      phone is null
      or phone ~ '^[+]?[0-9]{10,15}$'
    ),

  constraint schools_email_format
    check (
      email is null
      or (
        char_length(email) <= 254
        and email ~*
          '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
      )
    ),

  constraint schools_code_format
    check (
      school_code ~ '^SCH-[A-Z]{2}-[0-9]{4,}$'
    ),

  constraint schools_archive_consistency
    check (
      (
        deleted_at is null
        and deleted_by is null
      )
      or
      (
        deleted_at is not null
        and deleted_by is not null
      )
    )
);

create unique index schools_unique_active_identity
on public.schools (
  state_id,
  lower(btrim(name)),
  lower(btrim(lga))
)
where deleted_at is null;

create index schools_state_id_idx
on public.schools(state_id);

create index schools_active_state_idx
on public.schools(state_id)
where deleted_at is null;

create index schools_school_type_idx
on public.schools(school_type);

create index schools_created_at_idx
on public.schools(created_at desc);

create index schools_active_state_created_idx
on public.schools(
  state_id,
  created_at desc
)
where deleted_at is null;

create or replace function private.generate_school_code(
  target_state_id uuid
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_state_code text;
  v_next_number bigint;
begin

  if not private.can_access_state(
    target_state_id
  ) then
    raise exception
      'You cannot register schools in this state.'
      using errcode = '42501';
  end if;

  select upper(btrim(code))
  into v_state_code
  from public.states
  where id = target_state_id
    and is_active = true;

  if not found then
    raise exception
      'Invalid or inactive state.'
      using errcode = '22023';
  end if;

  insert into private.school_code_counters (
    state_id,
    last_number
  )
  values (
    target_state_id,
    1
  )
  on conflict (state_id)
  do update
  set last_number =
    private.school_code_counters.last_number + 1

  returning last_number
  into v_next_number;

  return
    'SCH-' ||
    v_state_code ||
    '-' ||
    lpad(
      v_next_number::text,
      greatest(
        4,
        char_length(v_next_number::text)
      ),
      '0'
    );

end;
$$;

revoke all on function
  private.generate_school_code(uuid)
from public, anon, authenticated;

create or replace function private.prepare_school_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

  if auth.uid() is null
    or not private.is_active_admin()
  then
    raise exception
      'An active administrator is required.'
      using errcode = '42501';
  end if;

  if not private.can_access_state(
    new.state_id
  ) then
    raise exception
      'You cannot register schools in this state.'
      using errcode = '42501';
  end if;

  -- Normalize school information.
  new.name := btrim(new.name);
  new.lga := btrim(new.lga);
  new.address := btrim(new.address);

  new.principal_name :=
    nullif(btrim(new.principal_name), '');

  new.contact_person :=
    nullif(btrim(new.contact_person), '');

  new.phone :=
    nullif(btrim(new.phone), '');

  new.email :=
    nullif(lower(btrim(new.email)), '');

  -- Generate trusted system metadata.
  new.id := gen_random_uuid();

  new.school_code :=
    private.generate_school_code(
      new.state_id
    );

  new.created_by := auth.uid();
  new.updated_by := auth.uid();

  new.created_at := now();
  new.updated_at := now();

  new.deleted_at := null;
  new.deleted_by := null;

  return new;

end;
$$;

create trigger schools_before_insert
before insert on public.schools
for each row
execute function private.prepare_school_insert();

revoke all on function
  private.prepare_school_insert()
from public, anon, authenticated;

create or replace function private.prepare_school_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

  if auth.uid() is null
    or not private.is_active_admin()
  then
    raise exception
      'An active administrator is required.'
      using errcode = '42501';
  end if;

  if not private.can_access_state(
    old.state_id
  ) then
    raise exception
      'You cannot modify schools in this state.'
      using errcode = '42501';
  end if;

  if old.deleted_at is not null then
    raise exception
      'Archived schools cannot be modified.'
      using errcode = '55000';
  end if;

  -- Prevent modification of system fields.

  if new.id is distinct from old.id then
    raise exception
      'School ID cannot be modified.'
      using errcode = '42501';
  end if;

  if new.state_id is distinct from old.state_id then
    raise exception
      'School jurisdiction cannot be modified.'
      using errcode = '42501';
  end if;

  if new.school_code is distinct from old.school_code then
    raise exception
      'School code cannot be modified.'
      using errcode = '42501';
  end if;

  if new.created_by is distinct from old.created_by then
    raise exception
      'School creator cannot be modified.'
      using errcode = '42501';
  end if;

  if new.created_at is distinct from old.created_at then
    raise exception
      'School creation timestamp cannot be modified.'
      using errcode = '42501';
  end if;

  -- Normalize editable fields.

  new.name := btrim(new.name);
  new.lga := btrim(new.lga);
  new.address := btrim(new.address);

  new.principal_name :=
    nullif(btrim(new.principal_name), '');

  new.contact_person :=
    nullif(btrim(new.contact_person), '');

  new.phone :=
    nullif(btrim(new.phone), '');

  new.email :=
    nullif(lower(btrim(new.email)), '');

  -- Handle soft deletion.

  if new.deleted_at is not null then

    new.deleted_at := now();
    new.deleted_by := auth.uid();

  else

    new.deleted_at := null;
    new.deleted_by := null;

  end if;

  new.updated_at := now();
  new.updated_by := auth.uid();

  return new;

end;
$$;

create trigger schools_before_update
before update on public.schools
for each row
execute function private.prepare_school_update();

revoke all on function
  private.prepare_school_update()
from public, anon, authenticated;

alter table public.schools
enable row level security;

-- Remove existing broad privileges.

revoke all on table public.schools
from public, anon, authenticated;

-- Authenticated administrators can read rows
-- permitted by RLS.

grant select on table public.schools
to authenticated;

-- Only business information can be supplied
-- when registering a school.

grant insert (
  state_id,
  name,
  lga,
  address,
  school_type,
  principal_name,
  contact_person,
  phone,
  email
)
on public.schools
to authenticated;

-- Only editable business fields and the
-- archive indicator can be updated.

grant update (
  name,
  lga,
  address,
  school_type,
  principal_name,
  contact_person,
  phone,
  email,
  deleted_at
)
on public.schools
to authenticated;

-- Explicitly prohibit permanent deletion.

revoke delete, truncate
on public.schools
from public, anon, authenticated;

grant usage on type public.school_type
to authenticated;