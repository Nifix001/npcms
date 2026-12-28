-- =====================================================
-- NPCMS PHASE 3.10.8
-- ADMINISTRATOR MANAGEMENT FINAL SECURITY CHECKS
-- READ ONLY
-- =====================================================

-- =====================================================
-- 1. Required database tables
-- =====================================================

with required_tables(table_name) as (

    values

        ('profiles'),

        ('admin_memberships'),

        ('administrator_invitations'),

        ('administrator_assignment_history'),

        ('administrator_status_history'),

        ('administrator_profile_history'),

        ('administrator_activity_logs')

)

select

    required.table_name,

    existing.tablename is not null
        as table_exists,

    coalesce(
        existing.rowsecurity,
        false
    ) as rls_enabled

from required_tables as required

left join pg_tables as existing

    on existing.schemaname = 'public'

    and existing.tablename = required.table_name

order by required.table_name;

-- =====================================================
-- 2. Required administrator RPC functions
-- =====================================================

with required_functions(function_name) as (

    values

        ('get_administrator_management_access'),

        ('get_administrator_target_access'),

        ('reserve_administrator_invitation'),

        ('complete_administrator_invitation'),

        ('fail_administrator_invitation'),

        ('accept_administrator_invitation'),

        ('get_administrator_assignment'),

        ('change_administrator_assignment'),

        ('get_administrator_assignment_history'),

        ('get_administrator_directory'),

        ('get_administrator_account_status'),

        ('change_administrator_account_status'),

        ('get_administrator_status_history'),

        ('get_my_administrator_profile'),

        ('update_my_administrator_profile'),

        ('get_my_administrator_profile_history'),

        ('get_administrator_activity')

)

select

    required.function_name,

    exists (

        select 1

        from pg_proc as p

        join pg_namespace as n

            on n.oid = p.pronamespace

        where n.nspname = 'public'

        and p.proname = required.function_name

    ) as function_exists

from required_functions as required

order by required.function_name;

-- =====================================================
-- 3. Administrator account integrity
-- =====================================================

select

    membership.user_id,

    membership.role,

    membership.state_id,

    profile.is_active as profile_active,

    membership.is_active as membership_active

from public.admin_memberships as membership

left join public.profiles as profile

    on profile.id = membership.user_id

where

    profile.id is null

    or profile.is_active
        is distinct from membership.is_active

    or (

        membership.role = 'STATE_ADMIN'

        and membership.state_id is null

    )

    or (

        membership.role in (

            'SUPER_ADMIN',

            'NATIONAL_ADMIN'

        )

        and membership.state_id is not null

    );

-- Expected: zero rows.

-- =====================================================
-- 4. Active administrator distribution
-- =====================================================

select

    membership.role,

    count(*) as total_accounts,

    count(*) filter (

        where membership.is_active

        and profile.is_active

    ) as active_accounts,

    count(*) filter (

        where not membership.is_active

        or not profile.is_active

    ) as inactive_accounts

from public.admin_memberships as membership

join public.profiles as profile

    on profile.id = membership.user_id

group by membership.role

order by membership.role;

-- =====================================================
-- 5. Active state admins assigned to inactive states
-- =====================================================

select

    membership.user_id,

    membership.state_id,

    state.name as state_name

from public.admin_memberships as membership

join public.states as state

    on state.id = membership.state_id

where membership.role = 'STATE_ADMIN'

and membership.is_active = true

and state.is_active = false;

-- Expected: zero rows, or documented remediation.

-- =====================================================
-- 6. Direct table mutation permissions
-- =====================================================

with protected_tables(table_name) as (

    values

        ('profiles'),

        ('admin_memberships'),

        ('administrator_invitations'),

        ('administrator_assignment_history'),

        ('administrator_status_history'),

        ('administrator_profile_history'),

        ('administrator_activity_logs')

),

checked_roles(role_name) as (

    values

        ('anon'),

        ('authenticated')

)

select

    protected.table_name,

    checked.role_name,

    has_table_privilege(

        checked.role_name,

        format(
            'public.%I',
            protected.table_name
        ),

        'INSERT'

    ) as can_insert,

    has_table_privilege(

        checked.role_name,

        format(
            'public.%I',
            protected.table_name
        ),

        'UPDATE'

    ) as can_update,

    has_table_privilege(

        checked.role_name,

        format(
            'public.%I',
            protected.table_name
        ),

        'DELETE'

    ) as can_delete,

    has_table_privilege(

        checked.role_name,

        format(
            'public.%I',
            protected.table_name
        ),

        'TRUNCATE'

    ) as can_truncate

from protected_tables as protected

cross join checked_roles as checked

order by

    protected.table_name,

    checked.role_name;

-- Expected: all mutation permissions false.

-- =====================================================
-- 7. Protected history table access
-- =====================================================

with protected_tables(table_name) as (

    values

        ('administrator_assignment_history'),

        ('administrator_status_history'),

        ('administrator_profile_history'),

        ('administrator_activity_logs')

),

checked_roles(role_name) as (

    values

        ('anon'),

        ('authenticated'),

        ('service_role')

)

select

    protected.table_name,

    checked.role_name,

    has_table_privilege(

        checked.role_name,

        format(
            'public.%I',
            protected.table_name
        ),

        'SELECT'

    ) as can_select,

    has_table_privilege(

        checked.role_name,

        format(
            'public.%I',
            protected.table_name
        ),

        'INSERT'

    ) as can_insert,

    has_table_privilege(

        checked.role_name,

        format(
            'public.%I',
            protected.table_name
        ),

        'UPDATE'

    ) as can_update,

    has_table_privilege(

        checked.role_name,

        format(
            'public.%I',
            protected.table_name
        ),

        'DELETE'

    ) as can_delete

from protected_tables as protected

cross join checked_roles as checked

order by

    protected.table_name,

    checked.role_name;

-- =====================================================
-- 8. RPC execution permissions
-- =====================================================

select

    p.proname as function_name,

    pg_get_function_identity_arguments(
        p.oid
    ) as arguments,

    p.prosecdef as security_definer,

    has_function_privilege(

        'anon',

        p.oid,

        'EXECUTE'

    ) as anonymous_execute,

    has_function_privilege(

        'authenticated',

        p.oid,

        'EXECUTE'

    ) as authenticated_execute,

    has_function_privilege(

        'service_role',

        p.oid,

        'EXECUTE'

    ) as service_role_execute

from pg_proc as p

join pg_namespace as n

    on n.oid = p.pronamespace

where n.nspname = 'public'

and (

    p.proname like '%administrator%'

)

order by p.proname;

-- =====================================================
-- 9. Security definer search paths
-- =====================================================

select

    n.nspname as schema_name,

    p.proname as function_name,

    p.proconfig as configuration

from pg_proc as p

join pg_namespace as n

    on n.oid = p.pronamespace

where n.nspname in (

    'public',

    'private'

)

and p.prosecdef = true

and p.proname like '%administrator%'

order by

    n.nspname,

    p.proname;

-- Review every security definer function.
-- Expected: explicitly restricted search_path.

-- =====================================================
-- 10. Invitation and membership consistency
-- =====================================================

select

    invitation.id as invitation_id,

    invitation.status,

    invitation.role as invitation_role,

    invitation.state_id as invitation_state,

    invitation.auth_user_id,

    membership.role as membership_role,

    membership.state_id as membership_state,

    membership.is_active

from public.administrator_invitations as invitation

left join public.admin_memberships as membership

    on membership.user_id =
        invitation.auth_user_id

where

    (

        invitation.status = 'SENT'

        and (

            membership.user_id is null

            or membership.is_active = true

            or membership.role
                is distinct from invitation.role

            or membership.state_id
                is distinct from invitation.state_id

        )

    )

    or (

        invitation.status = 'ACCEPTED'

        and membership.user_id is null

    );

-- Expected: zero rows.

-- =====================================================
-- 11. Expired unresolved invitations
-- =====================================================

select

    id,

    role,

    state_id,

    status,

    expires_at,

    auth_user_id is not null
        as has_auth_user

from public.administrator_invitations

where status in (

    'PENDING',

    'SENT'

)

and expires_at <= now()

order by expires_at;

-- These require review.
-- Do not automatically delete the associated Auth user.

-- =====================================================
-- 12. Protected super administrator history
-- =====================================================

select

    id,

    user_id,

    previous_role,

    new_role,

    changed_by,

    created_at

from public.administrator_assignment_history

where previous_role = 'SUPER_ADMIN'

or new_role = 'SUPER_ADMIN';

-- Expected: zero rows.

select

    id,

    user_id,

    role_at_change,

    changed_by,

    created_at

from public.administrator_status_history

where role_at_change = 'SUPER_ADMIN';

-- Expected: zero rows.

-- =====================================================
-- 13. Self-management violations
-- =====================================================

select

    'ASSIGNMENT' as history_type,

    id,

    user_id,

    changed_by,

    created_at

from public.administrator_assignment_history

where user_id = changed_by

union all

select

    'ACCOUNT_STATUS' as history_type,

    id,

    user_id,

    changed_by,

    created_at

from public.administrator_status_history

where user_id = changed_by;

-- Expected: zero rows.

-- =====================================================
-- 14. History immutability triggers
-- =====================================================

select

    event_object_table,

    trigger_name,

    event_manipulation,

    action_timing

from information_schema.triggers

where event_object_schema = 'public'

and event_object_table in (

    'administrator_assignment_history',

    'administrator_status_history',

    'administrator_profile_history',

    'administrator_activity_logs'

)

order by

    event_object_table,

    trigger_name,

    event_manipulation;

-- Expected: mutation protection for UPDATE and DELETE.

-- =====================================================
-- 15. Activity metadata review
-- =====================================================

select

    activity.id,

    activity.activity_type,

    metadata.key

from public.administrator_activity_logs
    as activity

cross join lateral

    jsonb_object_keys(activity.details)
        as metadata(key)

where metadata.key not in (

    'status',

    'previousStatus',

    'newStatus',

    'membershipActive',

    'previousRole',

    'newRole',

    'previousStateId',

    'newStateId',

    'previousActive',

    'newActive',

    'scope',

    'field'

);

-- Expected: zero rows.

-- =====================================================
-- 16. Final administrator module record counts
-- =====================================================

select

    'Administrator memberships' as record_type,

    count(*) as total

from public.admin_memberships

union all

select

    'Administrator invitations',

    count(*)

from public.administrator_invitations

union all

select

    'Assignment history',

    count(*)

from public.administrator_assignment_history

union all

select

    'Account status history',

    count(*)

from public.administrator_status_history

union all

select

    'Profile history',

    count(*)

from public.administrator_profile_history

union all

select

    'Administrator activity',

    count(*)

from public.administrator_activity_logs;