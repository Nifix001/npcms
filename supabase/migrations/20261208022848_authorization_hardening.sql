create or replace function private.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.current_admin_role() is not null;
$$;

create or replace function private.is_national_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    private.current_admin_role()
      in ('SUPER_ADMIN', 'NATIONAL_ADMIN'),
    false
  );
$$;

create or replace function private.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    private.current_admin_role() = 'SUPER_ADMIN',
    false
  );
$$;

create or replace function private.can_access_state(
  target_state_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    exists (
      select 1
      from public.states
      where id = target_state_id
        and is_active = true
    )
    and
    (
      private.is_national_admin()

      or

      (
        private.current_admin_role() = 'STATE_ADMIN'

        and private.current_admin_state_id()
          = target_state_id
      )
    ),
    false
  );
$$;

revoke all on schema private
from public, anon;

grant usage on schema private
to authenticated;

revoke all on function
  private.is_active_admin()
from public, anon;

revoke all on function
  private.is_national_admin()
from public, anon;

revoke all on function
  private.is_super_admin()
from public, anon;

revoke all on function
  private.can_access_state(uuid)
from public, anon;

grant execute on function
  private.is_active_admin()
to authenticated;

grant execute on function
  private.is_national_admin()
to authenticated;

grant execute on function
  private.is_super_admin()
to authenticated;

grant execute on function
  private.can_access_state(uuid)
to authenticated;