-- =====================================================
-- NPCMS PHASE 3.10.3
-- ADMINISTRATOR ASSIGNMENT SECURITY CHECKS
-- READ-ONLY
-- =====================================================


-- 1. Confirm assignment version column.

select

    column_name,

    data_type,

    is_nullable,

    column_default

from information_schema.columns

where table_schema = 'public'

and table_name = 'admin_memberships'

and column_name = 'assignment_version';


-- 2. Invalid assignment versions.
-- Expected: 0.

select count(*) as invalid_assignment_versions

from public.admin_memberships

where assignment_version < 1

or assignment_version is null;


-- 3. Confirm history RLS.

select

    tablename,

    rowsecurity

from pg_tables

where schemaname = 'public'

and tablename =
    'administrator_assignment_history';


-- 4. Confirm history table privileges.
-- Expected: all false.

select

    role_name,

    has_table_privilege(
        role_name,
        'public.administrator_assignment_history',
        'SELECT'
    ) as can_select,

    has_table_privilege(
        role_name,
        'public.administrator_assignment_history',
        'INSERT'
    ) as can_insert,

    has_table_privilege(
        role_name,
        'public.administrator_assignment_history',
        'UPDATE'
    ) as can_update,

    has_table_privilege(
        role_name,
        'public.administrator_assignment_history',
        'DELETE'
    ) as can_delete

from (
    values
        ('anon'),
        ('authenticated'),
        ('service_role')
) as roles(role_name);


-- 5. Confirm version and history triggers.

select

    event_object_table,

    trigger_name,

    event_manipulation,

    action_timing

from information_schema.triggers

where event_object_schema = 'public'

and trigger_name in (

    'administrator_assignment_version_trigger',

    'administrator_assignment_history_immutable'
);


-- 6. Invalid current role assignments.
-- Expected: 0.

select count(*) as invalid_role_assignments

from public.admin_memberships

where (

    role = 'STATE_ADMIN'

    and state_id is null

)

or (

    role in (
        'SUPER_ADMIN',
        'NATIONAL_ADMIN'
    )

    and state_id is not null

);


-- 7. Self-management history.
-- Expected: 0.

select count(*) as self_management_records

from public.administrator_assignment_history

where user_id = changed_by;


-- 8. Protected role changes.
-- Expected: 0.

select count(*) as protected_role_changes

from public.administrator_assignment_history

where previous_role = 'SUPER_ADMIN'

or new_role = 'SUPER_ADMIN';


-- 9. Invalid version transitions.
-- Expected: 0.

select count(*) as invalid_version_transitions

from public.administrator_assignment_history

where new_version <>
    previous_version + 1;


-- 10. Duplicate assignment versions.
-- Expected: no rows.

select

    user_id,

    new_version,

    count(*) as total

from public.administrator_assignment_history

group by user_id, new_version

having count(*) > 1;


-- 11. Compare latest recorded history
-- with current membership assignment.
-- Investigate nonzero results.

with latest_history as (

    select distinct on (user_id)

        user_id,

        new_role,

        new_state_id,

        new_version

    from public.administrator_assignment_history

    order by
        user_id,
        new_version desc

)

select

    membership.user_id,

    membership.role,

    membership.state_id,

    membership.assignment_version,

    history.new_role,

    history.new_state_id,

    history.new_version

from public.admin_memberships
    as membership

join latest_history
    as history

    on history.user_id =
        membership.user_id

where membership.role <>
    history.new_role

or membership.state_id
    is distinct from history.new_state_id

or membership.assignment_version <>
    history.new_version;


-- 12. Membership changes without history.
-- Investigate nonzero results.

select

    membership.user_id,

    membership.assignment_version

from public.admin_memberships
    as membership

left join public.administrator_assignment_history
    as history

    on history.user_id =
        membership.user_id

    and history.new_version =
        membership.assignment_version

where membership.assignment_version > 1

and history.id is null;


-- 13. Confirm pending invitation consistency.

select

    invitation.id,

    invitation.auth_user_id,

    invitation.role,

    membership.role,

    invitation.state_id,

    membership.state_id

from public.administrator_invitations
    as invitation

join public.admin_memberships
    as membership

    on membership.user_id =
        invitation.auth_user_id

where invitation.status = 'SENT'

and (

    invitation.role <> membership.role

    or invitation.state_id
        is distinct from membership.state_id

);


-- 14. Confirm RPC privileges.

select

    role_name,

    has_function_privilege(
        role_name,

        'public.get_administrator_assignment(uuid)',

        'EXECUTE'
    ) as can_read_assignment,

    has_function_privilege(
        role_name,

        'public.get_administrator_assignment_history(uuid)',

        'EXECUTE'
    ) as can_read_history,

    has_function_privilege(
        role_name,

        'public.change_administrator_assignment(uuid,uuid,public.admin_role,uuid,integer,text)',

        'EXECUTE'
    ) as can_change_assignment

from (
    values
        ('anon'),
        ('authenticated'),
        ('service_role')
) as roles(role_name);


-- 15. Confirm active super administrator count.

select count(*) as active_super_administrators

from public.admin_memberships
    as membership

join public.profiles
    as profile

    on profile.id =
        membership.user_id

where membership.role = 'SUPER_ADMIN'

and membership.is_active = true

and profile.is_active = true;