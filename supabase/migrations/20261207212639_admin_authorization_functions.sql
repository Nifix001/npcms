
-- =====================================================
-- NPCMS PHASE 3.1C
-- ADMIN AUTHORIZATION FUNCTIONS
-- =====================================================

begin;

-- Private schema for internal authorization functions

create schema if not exists private;

revoke all on schema private
from public, anon, authenticated;

grant usage on schema private
to authenticated;

-- =====================================================
-- 1. GET CURRENT ADMIN ROLE
-- =====================================================

create or replace function private.current_admin_role()
returns public.admin_role

language sql
stable
security definer
set search_path = ''

as $$

  select membership.role

  from public.admin_memberships membership

  join public.profiles profile
    on profile.id = membership.user_id

  where membership.user_id = (select auth.uid())
    and membership.is_active = true
    and profile.is_active = true

  limit 1;

$$;

-- =====================================================
-- 2. GET CURRENT ADMIN STATE
-- =====================================================

create or replace function private.current_admin_state_id()
returns uuid

language sql
stable
security definer
set search_path = ''

as $$

  select membership.state_id

  from public.admin_memberships membership

  join public.profiles profile
    on profile.id = membership.user_id

  where membership.user_id = (select auth.uid())
    and membership.is_active = true
    and profile.is_active = true

  limit 1;

$$;

-- =====================================================
-- 3. VERIFY STATE ADMIN PERMISSIONS
-- =====================================================

create or replace function private.can_verify_state(
  target_state_id uuid
)
returns boolean

language sql
stable
security definer
set search_path = ''

as $$

  select coalesce(
    private.current_admin_role() =
      'STATE_ADMIN'::public.admin_role

    and private.current_admin_state_id() =
      target_state_id,

    false
  );

$$;

-- =====================================================
-- 4. RESTRICT FUNCTION EXECUTION
-- =====================================================

revoke all on function
  private.current_admin_role()
from public, anon;

revoke all on function
  private.current_admin_state_id()
from public, anon;

revoke all on function
  private.can_verify_state(uuid)
from public, anon;

grant execute on function
  private.current_admin_role()
to authenticated;

grant execute on function
  private.current_admin_state_id()
to authenticated;

grant execute on function
  private.can_verify_state(uuid)
to authenticated;

-- =====================================================
-- 5. AUTOMATIC UPDATED_AT FUNCTION
-- =====================================================

create or replace function public.set_updated_at()
returns trigger

language plpgsql
set search_path = ''

as $$

begin

  new.updated_at = pg_catalog.now();

  return new;

end;

$$;

-- =====================================================
-- 6. PROFILE UPDATE TRIGGER
-- =====================================================

drop trigger if exists
  set_profiles_updated_at
on public.profiles;

create trigger set_profiles_updated_at

before update on public.profiles

for each row

execute function public.set_updated_at();

-- =====================================================
-- 7. MEMBERSHIP UPDATE TRIGGER
-- =====================================================

drop trigger if exists
  set_memberships_updated_at
on public.admin_memberships;

create trigger set_memberships_updated_at

before update on public.admin_memberships

for each row

execute function public.set_updated_at();

commit;
