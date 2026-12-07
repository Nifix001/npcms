
-- =====================================================
-- NPCMS PHASE 3.1B
-- INITIAL DATABASE FOUNDATION
-- =====================================================

begin;

-- =====================================================
-- 1. ADMINISTRATOR ROLE ENUM
-- =====================================================

create type public.admin_role as enum (
  'SUPER_ADMIN',
  'NATIONAL_ADMIN',
  'STATE_ADMIN'
);

-- =====================================================
-- 2. STATES TABLE
-- Nigeria: 36 states + FCT
-- =====================================================

create table public.states (
  id uuid primary key default gen_random_uuid(),

  code varchar(3) not null unique,

  name text not null unique,

  is_fct boolean not null default false,

  is_active boolean not null default true,

  created_at timestamptz not null default now(),

  constraint states_code_length_check
    check (char_length(code) between 2 and 3),

  constraint states_fct_code_check
    check (
      (is_fct = true and code = 'FCT')
      or
      (is_fct = false and code <> 'FCT')
    )
);

-- =====================================================
-- 3. PROFILES TABLE
-- Extends Supabase authentication users
-- =====================================================

create table public.profiles (
  id uuid primary key
    references auth.users(id)
    on delete cascade,

  full_name text not null,

  is_active boolean not null default true,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  constraint profiles_full_name_check
    check (char_length(trim(full_name)) > 0)
);

-- =====================================================
-- 4. ADMIN MEMBERSHIPS TABLE
-- One administrator account = one membership
-- =====================================================

create table public.admin_memberships (
  user_id uuid primary key
    references public.profiles(id)
    on delete cascade,

  role public.admin_role not null,

  state_id uuid
    references public.states(id)
    on delete restrict,

  is_active boolean not null default true,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  constraint admin_memberships_role_state_check
    check (
      (
        role = 'STATE_ADMIN'
        and state_id is not null
      )
      or
      (
        role in ('SUPER_ADMIN', 'NATIONAL_ADMIN')
        and state_id is null
      )
    )
);

-- =====================================================
-- 5. INDEXES
-- =====================================================

create index idx_admin_memberships_state_id
on public.admin_memberships(state_id);

create index idx_admin_memberships_role
on public.admin_memberships(role);

-- =====================================================
-- 6. ENABLE ROW LEVEL SECURITY
-- =====================================================

alter table public.states
enable row level security;

alter table public.profiles
enable row level security;

alter table public.admin_memberships
enable row level security;

-- =====================================================
-- 7. GRANT MINIMUM READ ACCESS
-- RLS determines which rows are visible.
-- =====================================================

grant usage on schema public to authenticated;

grant select on
  public.states,
  public.profiles,
  public.admin_memberships
to authenticated;

-- =====================================================
-- 8. STATES SECURITY POLICY
-- Authenticated users can read active states.
-- =====================================================

create policy "authenticated_read_active_states"
on public.states
for select
to authenticated
using (is_active = true);

-- =====================================================
-- 9. PROFILES SECURITY POLICY
-- Administrators can read their own profile.
-- =====================================================

create policy "users_read_own_profile"
on public.profiles
for select
to authenticated
using (
  id = (select auth.uid())
);

-- =====================================================
-- 10. ADMIN MEMBERSHIP SECURITY POLICY
-- Administrators can read their own membership.
-- =====================================================

create policy "users_read_own_membership"
on public.admin_memberships
for select
to authenticated
using (
  user_id = (select auth.uid())
);

commit;
