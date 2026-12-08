-- Remove the guard if it already exists.
drop policy if exists "states_select_scope_guard"
on public.states;

-- Enforce jurisdiction restrictions for authenticated users.
create policy "states_select_scope_guard"
on public.states
as restrictive
for select
to authenticated
using (
  is_active = true
  and (
    -- Super and National Administrators
    private.is_national_admin()

    or

    -- State Administrator: assigned state only
    (
      private.current_admin_role() = 'STATE_ADMIN'
      and id = private.current_admin_state_id()
    )
  )
);