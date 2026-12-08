create type public.participant_gender as enum (
  'MALE',
  'FEMALE'
);

create type public.verification_status as enum (
  'PENDING',
  'VERIFIED',
  'REJECTED',
  'CORRECTION_REQUIRED'
);

create type public.biometric_status as enum (
  'NOT_ENROLLED',
  'PARTIALLY_ENROLLED',
  'ENROLLED',
  'CAPTURE_FAILED',
  'REVIEW_REQUIRED',
  'EXEMPTION_PENDING',
  'EXEMPTED'
);

create type public.playing_position as enum (
  'GOALKEEPER',
  'DEFENDER',
  'MIDFIELDER',
  'FORWARD'
);

create type public.shirt_size as enum (
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL'
);

create table public.participants (
  id uuid primary key default gen_random_uuid(),

  registration_id text not null unique,

  edition_id uuid not null
    references public.championship_editions(id)
    on delete restrict,

  state_id uuid not null
    references public.states(id)
    on delete restrict,

  school_id uuid not null,

  surname text not null,
  first_name text not null,
  other_names text,
  nickname text,

  date_of_birth date not null,
  gender public.participant_gender not null,

  nationality text not null,
  place_of_birth text not null,

  email text,
  phone text,

  admission_number text not null,
  year_admitted integer not null,
  hobbies text,

  verification_status public.verification_status
    not null default 'PENDING',

  biometric_status public.biometric_status
    not null default 'NOT_ENROLLED',

  verification_remarks text,

  verified_at timestamptz,

  verified_by uuid
    references public.profiles(id)
    on delete restrict,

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

  constraint participant_school_state_fk
    foreign key (school_id, state_id)
    references public.schools(id, state_id)
    on delete restrict,

  constraint participant_id_state_unique
    unique (id, state_id),

  constraint participant_surname_length
    check (
      char_length(btrim(surname))
      between 2 and 100
    ),

  constraint participant_first_name_length
    check (
      char_length(btrim(first_name))
      between 2 and 100
    ),

  constraint participant_nationality_length
    check (
      char_length(btrim(nationality))
      between 2 and 100
    ),

  constraint participant_birthplace_length
    check (
      char_length(btrim(place_of_birth))
      between 2 and 200
    ),

  constraint participant_admission_number_length
    check (
      char_length(btrim(admission_number))
      between 1 and 100
    ),

  constraint participant_birth_date_valid
    check (date_of_birth >= date '1900-01-01'),

  constraint participant_admission_year_valid
    check (year_admitted between 1990 and 2100),

  constraint participant_phone_valid
    check (
      phone is null
      or phone ~ '^[+]?[0-9]{10,15}$'
    ),

  constraint participant_email_valid
    check (
      email is null
      or (
        char_length(email) <= 254
        and email ~*
          '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
      )
    ),

  constraint participant_registration_format
    check (
      registration_id ~
        '^NPC-[0-9]{4}-[A-Z]{2}-[0-9]{6,}$'
    ),

  constraint participant_verification_consistency
    check (
      (
        verification_status = 'VERIFIED'
        and verified_at is not null
        and verified_by is not null
      )
      or
      (
        verification_status <> 'VERIFIED'
        and verified_at is null
        and verified_by is null
      )
    ),

  constraint participant_archive_consistency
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

create table public.participant_sports (
  participant_id uuid primary key,

  state_id uuid not null,

  height_cm numeric(5, 2) not null,

  weight_kg numeric(5, 2) not null,

  shoe_size text not null,

  shirt_size public.shirt_size not null,

  position public.playing_position not null,

  jersey_number integer not null,

  created_at timestamptz
    not null default now(),

  updated_at timestamptz
    not null default now(),

  constraint participant_sports_state_fk
    foreign key (participant_id, state_id)
    references public.participants(id, state_id)
    on delete restrict,

  constraint participant_height_valid
    check (
      height_cm > 0
      and height_cm <= 250
    ),

  constraint participant_weight_valid
    check (
      weight_kg > 0
      and weight_kg <= 300
    ),

  constraint participant_jersey_valid
    check (
      jersey_number between 1 and 99
    ),

  constraint participant_shoe_size_valid
    check (
      char_length(btrim(shoe_size))
      between 1 and 20
    )
);

create unique index participants_unique_admission
on public.participants (
  edition_id,
  school_id,
  lower(btrim(admission_number))
)
where deleted_at is null;

create index participants_state_idx
on public.participants(state_id);

create index participants_school_idx
on public.participants(school_id);

create index participants_edition_idx
on public.participants(edition_id);

create index participants_active_state_created_idx
on public.participants(
  state_id,
  created_at desc,
  id desc
)
where deleted_at is null;

create index participants_active_edition_created_idx
on public.participants(
  edition_id,
  created_at desc,
  id desc
)
where deleted_at is null;

create index participants_verification_idx
on public.participants(
  state_id,
  verification_status
)
where deleted_at is null;

create index participants_biometric_idx
on public.participants(
  state_id,
  biometric_status
)
where deleted_at is null;

create index participant_sports_state_idx
on public.participant_sports(state_id);

alter table public.participants
enable row level security;

alter table public.participant_sports
enable row level security;

create policy "Administrators read authorized participants"
on public.participants
for select
to authenticated
using (
  private.can_access_state(state_id)
);

create policy "Administrators read authorized sports records"
on public.participant_sports
for select
to authenticated
using (
  private.can_access_state(state_id)
);

revoke all on table
  public.participants,
  public.participant_sports
from public, anon, authenticated;

grant select on table
  public.participants,
  public.participant_sports
to authenticated;

create or replace function private.protect_school_archive()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

  if old.deleted_at is null
    and new.deleted_at is not null
  then

    if exists (
      select 1
      from public.participants p
      where p.school_id = old.id
        and p.deleted_at is null
    ) then

      raise exception
        'School has active registered participants.'
        using errcode = '55000';

    end if;

  end if;

  return new;

end;
$$;

create trigger schools_protect_archive
before update on public.schools
for each row
execute function private.protect_school_archive();

revoke all on function
  private.protect_school_archive()
from public, anon, authenticated;

create or replace function private.invalidate_school_participants()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

  if new.name is distinct from old.name
    or new.address is distinct from old.address
    or new.lga is distinct from old.lga
    or new.school_type is distinct from old.school_type
  then

    update public.participants
    set
      verification_status = 'PENDING',
      verification_remarks =
        'School information changed. Review required.',
      verified_at = null,
      verified_by = null,
      updated_at = now(),
      updated_by = auth.uid()
    where school_id = new.id
      and deleted_at is null;

  end if;

  return new;

end;
$$;

create trigger schools_invalidate_participants
after update on public.schools
for each row
execute function private.invalidate_school_participants();

revoke all on function
  private.invalidate_school_participants()
from public, anon, authenticated;

