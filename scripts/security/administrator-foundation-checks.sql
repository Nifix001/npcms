-- =====================================================
-- NPCMS PHASE 3.10.1
-- ADMINISTRATOR FOUNDATION SECURITY CHECKS
-- READ-ONLY
-- =====================================================


-- 1. Confirm existing administrator roles.

select
    enumlabel as administrator_role

from pg_enum

where enumtypid =
    'public.admin_role'::regtype

order by enumsortorder;


-- 2. Confirm RLS configuration.

select
    schemaname,
    tablename,
    rowsecurity

from pg_tables

where schemaname = 'public'

and tablename in (
    'profiles',
    'admin_memberships'
);


-- 3. Check direct table permissions.

select
    role_name,

    table_name,

    has_table_privilege(
        role_name,
        table_name,
        'SELECT'
    ) as can_select,

    has_table_privilege(
        role_name,
        table_name,
        'INSERT'
    ) as can_insert,

    has_table_privilege(
        role_name,
        table_name,
        'UPDATE'
    ) as can_update,

    has_table_privilege(
        role_name,
        table_name,
        'DELETE'
    ) as can_delete

from (
    values
        ('anon'),
        ('authenticated')
) as roles(role_name)

cross join (
    values
        ('public.profiles'),
        ('public.admin_memberships')
) as tables(table_name);


-- 4. Check column-level write privileges.
-- Expected: no rows.

select
    grantee,
    table_name,
    column_name,
    privilege_type

from information_schema.column_privileges

where table_schema = 'public'

and table_name in (
    'profiles',
    'admin_memberships'
)

and grantee in (
    'PUBLIC',
    'anon',
    'authenticated'
)

and privilege_type in (
    'INSERT',
    'UPDATE'
);


-- 5. Inspect existing RLS policies.

select
    tablename,
    policyname,
    roles,
    cmd,
    qual,
    with_check

from pg_policies

where schemaname = 'public'

and tablename in (
    'profiles',
    'admin_memberships'
);


-- 6. Check invalid role assignments.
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


-- 7. Check orphaned memberships.
-- Expected: 0.

select count(*) as orphaned_memberships

from public.admin_memberships
    as membership

left join public.profiles
    as profile

    on profile.id =
        membership.user_id

where profile.id is null;


-- 8. Check profiles without authentication users.
-- Expected: 0.

select count(*) as orphaned_profiles

from public.profiles as profile

left join auth.users as auth_user

    on auth_user.id =
        profile.id

where auth_user.id is null;


-- 9. Check administrators assigned
-- to inactive states.
-- Investigate any nonzero result.

select count(*) as inactive_state_assignments

from public.admin_memberships
    as membership

join public.states as state

    on state.id =
        membership.state_id

where membership.role =
    'STATE_ADMIN'

and membership.is_active = true

and state.is_active = false;


-- 10. Check activation inconsistencies.
-- Investigate nonzero results.

select count(*) as activation_mismatches

from public.admin_memberships
    as membership

join public.profiles
    as profile

    on profile.id =
        membership.user_id

where membership.is_active <>
    profile.is_active;


-- 11. Confirm at least one active super administrator.

select count(*) as active_super_administrators

from public.admin_memberships
    as membership

join public.profiles
    as profile

    on profile.id =
        membership.user_id

where membership.role =
    'SUPER_ADMIN'

and membership.is_active = true

and profile.is_active = true;


-- 12. Administrator distribution by role.

select
    membership.role,

    count(*) as total_accounts,

    count(*) filter (
        where membership.is_active

        and profile.is_active
    ) as active_memberships_and_profiles,

    count(*) filter (
        where not membership.is_active

        or not profile.is_active
    ) as inactive_accounts

from public.admin_memberships
    as membership

join public.profiles
    as profile

    on profile.id =
        membership.user_id

group by membership.role

order by membership.role;


-- 13. Administrator distribution by state.

select
    state.name as state_name,

    count(membership.user_id)
        as total_administrators,

    count(membership.user_id) filter (
        where membership.is_active

        and profile.is_active

        and state.is_active
    ) as active_administrators

from public.states as state

left join public.admin_memberships
    as membership

    on membership.state_id =
        state.id

    and membership.role =
        'STATE_ADMIN'

left join public.profiles
    as profile

    on profile.id =
        membership.user_id

group by
    state.id,
    state.name

order by state.name;


-- 14. Check public RPC privileges.

select
    role_name,

    has_function_privilege(
        role_name,
        'public.get_administrator_management_access()',
        'EXECUTE'
    ) as can_get_management_access,

    has_function_privilege(
        role_name,
        'public.get_administrator_target_access(uuid)',
        'EXECUTE'
    ) as can_get_target_access

from (
    values
        ('anon'),
        ('authenticated'),
        ('service_role')
) as roles(role_name);


-- 15. Check private function privileges.
-- Expected: all false.

select
    role_name,

    has_function_privilege(
        role_name,
        'private.can_view_administrator(uuid)',
        'EXECUTE'
    ) as can_call_view_helper,

    has_function_privilege(
        role_name,
        'private.can_manage_administrator(uuid)',
        'EXECUTE'
    ) as can_call_manage_helper,

    has_function_privilege(
        role_name,
        'private.can_assign_administrator_role(public.admin_role,uuid)',
        'EXECUTE'
    ) as can_call_assignment_helper

from (
    values
        ('anon'),
        ('authenticated'),
        ('service_role')
) as roles(role_name);