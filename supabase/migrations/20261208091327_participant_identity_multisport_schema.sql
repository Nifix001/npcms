
-- =========================================================
-- NPCMS: Protected participant identity
-- =========================================================

create table private.participant_identity (
  participant_id uuid primary key
    references public.participants(id)
    on delete restrict,

  nin_ciphertext bytea not null,

  nin_lookup_hash bytea not null unique,

  nin_last4 text not null
    check (nin_last4 ~ '^[0-9]{4}$'),

  encryption_secret_id uuid not null,

  hash_secret_id uuid not null,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now()
);

alter table private.participant_identity
enable row level security;

revoke all on table private.participant_identity
from public, anon, authenticated;

comment on table private.participant_identity is
'Restricted storage for encrypted NPCMS participant identity information.';


-- =========================================================
-- Store NIN securely
-- =========================================================

create or replace function private.store_participant_nin(
  p_participant_id uuid,
  p_nin text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_state_id uuid;

  v_encryption_key text;
  v_hash_key text;

  v_encryption_secret_id uuid;
  v_hash_secret_id uuid;

begin

  if auth.uid() is null then
    raise exception 'Authentication required.'
      using errcode = '42501';
  end if;

  if p_nin is null or p_nin !~ '^[0-9]{11}$' then
    raise exception 'NIN must contain exactly 11 digits.'
      using errcode = '22023';
  end if;

  select state_id
  into v_state_id
  from public.participants
  where id = p_participant_id
    and deleted_at is null;

  if not found
    or not private.can_access_state(v_state_id)
  then
    raise exception 'Unauthorized participant access.'
      using errcode = '42501';
  end if;

  -- Retrieve encryption key from Vault.

  select
    id,
    decrypted_secret
  into
    v_encryption_secret_id,
    v_encryption_key
  from vault.decrypted_secrets
  where name = 'npcms_nin_encryption_key'
  limit 1;

  if v_encryption_key is null then
    raise exception 'NIN encryption configuration unavailable.';
  end if;

  -- Retrieve separate HMAC key from Vault.

  select
    id,
    decrypted_secret
  into
    v_hash_secret_id,
    v_hash_key
  from vault.decrypted_secrets
  where name = 'npcms_nin_hash_key'
  limit 1;

  if v_hash_key is null then
    raise exception 'NIN lookup configuration unavailable.';
  end if;

  -- Encrypt NIN and generate keyed duplicate lookup.

  insert into private.participant_identity (
    participant_id,
    nin_ciphertext,
    nin_lookup_hash,
    nin_last4,
    encryption_secret_id,
    hash_secret_id
  )
  values (
    p_participant_id,

    extensions.pgp_sym_encrypt(
      p_nin,
      v_encryption_key,
      'cipher-algo=aes256, compress-algo=0'
    ),

    extensions.hmac(
      convert_to(p_nin, 'UTF8'),
      convert_to(v_hash_key, 'UTF8'),
      'sha256'
    ),

    right(p_nin, 4),

    v_encryption_secret_id,
    v_hash_secret_id
  )

  on conflict (participant_id)
  do update set
    nin_ciphertext = excluded.nin_ciphertext,
    nin_lookup_hash = excluded.nin_lookup_hash,
    nin_last4 = excluded.nin_last4,
    encryption_secret_id = excluded.encryption_secret_id,
    hash_secret_id = excluded.hash_secret_id,
    updated_at = now();

end;
$$;

revoke all on function
  private.store_participant_nin(uuid, text)
from public, anon, authenticated;


-- =========================================================
-- NPCMS: Sports catalogue
-- =========================================================

create table public.sports (
  id uuid primary key default gen_random_uuid(),

  code text not null unique,

  name text not null,

  description text,

  sport_format text not null default 'BOTH'
    check (
      sport_format in (
        'INDIVIDUAL',
        'TEAM',
        'BOTH'
      )
    ),

  registration_fields jsonb not null default '[]'::jsonb,

  is_active boolean not null default true,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  constraint sports_code_valid
    check (code ~ '^[A-Z0-9_]{2,40}$'),

  constraint sports_name_valid
    check (char_length(btrim(name)) between 2 and 100),

  constraint sports_fields_array
    check (jsonb_typeof(registration_fields) = 'array')
);

create unique index sports_unique_name_idx
on public.sports(lower(btrim(name)));


-- Starter catalogue, not a closed list.

insert into public.sports (
  code,
  name,
  sport_format
)
values
  ('ATHLETICS', 'Athletics', 'INDIVIDUAL'),
  ('BADMINTON', 'Badminton', 'BOTH'),
  ('BASKETBALL', 'Basketball', 'TEAM'),
  ('BOXING', 'Boxing', 'INDIVIDUAL'),
  ('CHESS', 'Chess', 'INDIVIDUAL'),
  ('CRICKET', 'Cricket', 'TEAM'),
  ('CYCLING', 'Cycling', 'INDIVIDUAL'),
  ('FOOTBALL', 'Football', 'TEAM'),
  ('GYMNASTICS', 'Gymnastics', 'INDIVIDUAL'),
  ('HANDBALL', 'Handball', 'TEAM'),
  ('HOCKEY', 'Hockey', 'TEAM'),
  ('JUDO', 'Judo', 'INDIVIDUAL'),
  ('KARATE', 'Karate', 'INDIVIDUAL'),
  ('RUGBY', 'Rugby', 'TEAM'),
  ('SCRABBLE', 'Scrabble', 'INDIVIDUAL'),
  ('SWIMMING', 'Swimming', 'INDIVIDUAL'),
  ('TABLE_TENNIS', 'Table Tennis', 'BOTH'),
  ('TAEKWONDO', 'Taekwondo', 'INDIVIDUAL'),
  ('TENNIS', 'Tennis', 'BOTH'),
  ('VOLLEYBALL', 'Volleyball', 'TEAM'),
  ('WEIGHTLIFTING', 'Weightlifting', 'INDIVIDUAL'),
  ('WRESTLING', 'Wrestling', 'INDIVIDUAL')

on conflict (code) do nothing;


-- =========================================================
-- NPCMS: Championship events and disciplines
-- =========================================================

create table public.championship_events (
  id uuid primary key default gen_random_uuid(),

  edition_id uuid not null
    references public.championship_editions(id)
    on delete restrict,

  sport_id uuid not null
    references public.sports(id)
    on delete restrict,

  event_code text not null,

  name text not null,

  discipline text,

  age_category text,

  gender_category text not null default 'MIXED'
    check (
      gender_category in (
        'MALE',
        'FEMALE',
        'MIXED'
      )
    ),

  registration_fields jsonb not null default '[]'::jsonb,

  is_active boolean not null default true,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  constraint event_code_unique
    unique (edition_id, sport_id, event_code),

  constraint event_composite_unique
    unique (id, edition_id, sport_id),

  constraint event_name_valid
    check (char_length(btrim(name)) between 2 and 150),

  constraint event_fields_array
    check (jsonb_typeof(registration_fields) = 'array')
);


create index championship_events_edition_sport_idx
on public.championship_events(
  edition_id,
  sport_id
)
where is_active = true;


-- =========================================================
-- NPCMS: Multiple sports per participant
-- =========================================================

alter table public.participants
add constraint participants_id_state_edition_unique
unique (id, state_id, edition_id);


create table public.participant_sport_entries (
  id uuid primary key default gen_random_uuid(),

  participant_id uuid not null,

  state_id uuid not null,

  edition_id uuid not null,

  sport_id uuid not null
    references public.sports(id)
    on delete restrict,

  event_id uuid,

  registration_attributes jsonb not null default '{}'::jsonb,

  created_by uuid not null
    references public.profiles(id)
    on delete restrict,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  constraint sport_entry_participant_fk
    foreign key (
      participant_id,
      state_id,
      edition_id
    )
    references public.participants(
      id,
      state_id,
      edition_id
    )
    on delete restrict,

  constraint sport_entry_event_fk
    foreign key (
      event_id,
      edition_id,
      sport_id
    )
    references public.championship_events(
      id,
      edition_id,
      sport_id
    )
    on delete restrict,

  constraint sport_entry_attributes_object
    check (
      jsonb_typeof(registration_attributes) = 'object'
      and pg_column_size(registration_attributes) <= 16384
    )
);


-- One entry per participant per selected event.

create unique index participant_event_unique_idx
on public.participant_sport_entries(
  participant_id,
  event_id
)
where event_id is not null;


-- One general sport entry where no specific event is selected.

create unique index participant_general_sport_unique_idx
on public.participant_sport_entries(
  participant_id,
  sport_id
)
where event_id is null;


create index participant_sport_entries_state_idx
on public.participant_sport_entries(
  state_id,
  edition_id,
  sport_id
);


create index participant_sport_entries_participant_idx
on public.participant_sport_entries(
  participant_id
);


-- =========================================================
-- NPCMS: Optional general athlete measurements
-- =========================================================

create table public.participant_measurements (
  participant_id uuid primary key,

  state_id uuid not null,

  height_cm numeric(5,2),

  weight_kg numeric(5,2),

  shoe_size text,

  shirt_size public.shirt_size,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  constraint participant_measurements_state_fk
    foreign key (participant_id, state_id)
    references public.participants(id, state_id)
    on delete restrict,

  constraint measurements_height_valid
    check (
      height_cm is null
      or height_cm between 1 and 250
    ),

  constraint measurements_weight_valid
    check (
      weight_kg is null
      or weight_kg between 1 and 300
    ),

  constraint measurements_shoe_size_valid
    check (
      shoe_size is null
      or char_length(btrim(shoe_size)) between 1 and 20
    )
);


-- Preserve existing physical measurements.

insert into public.participant_measurements (
  participant_id,
  state_id,
  height_cm,
  weight_kg,
  shoe_size,
  shirt_size,
  created_at,
  updated_at
)
select
  participant_id,
  state_id,
  height_cm,
  weight_kg,
  shoe_size,
  shirt_size,
  created_at,
  updated_at
from public.participant_sports
on conflict (participant_id) do nothing;


-- =========================================================
-- Row Level Security
-- =========================================================

alter table public.sports
enable row level security;

alter table public.championship_events
enable row level security;

alter table public.participant_sport_entries
enable row level security;

alter table public.participant_measurements
enable row level security;


create policy "Administrators view active sports"
on public.sports
for select
to authenticated
using (is_active = true);


create policy "Administrators view active championship events"
on public.championship_events
for select
to authenticated
using (is_active = true);


create policy "Administrators view authorized sport entries"
on public.participant_sport_entries
for select
to authenticated
using (
  private.can_access_state(state_id)
);


create policy "Administrators view authorized measurements"
on public.participant_measurements
for select
to authenticated
using (
  private.can_access_state(state_id)
);


-- Authenticated users may read the catalogue only.

revoke all on public.sports,
  public.championship_events
from anon, authenticated;

grant select on public.sports,
  public.championship_events
to authenticated;


-- Sport entries and measurements have no direct-write access.

revoke all on public.participant_sport_entries,
  public.participant_measurements
from public, anon, authenticated;

grant select on public.participant_sport_entries,
  public.participant_measurements
to authenticated;
