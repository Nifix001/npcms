-- =====================================================
-- NPCMS PHASE 3.10.5
-- ACCOUNT STATUS SECURITY CHECKS
-- READ ONLY
-- =====================================================


-- 1. Confirm status version column.

select

    column_name,

    data_type,

    is_nullable,

    column_default

from information_schema.columns

where table_schema = 'public'

and table_name = 'admin_memberships'

and column_name = 'status_version';


-- 2. Confirm valid status versions.
-- Expected: 0.

select count(*) as invalid_status_versions

from public.admin_memberships

where status_version < 1

or status_version is null;


-- 3. Confirm history RLS.

select

    tablename,

    rowsecurity

from pg_tables

where schemaname = 'public'

and tablename = 'administrator_status_history';


-- 4. Confirm direct history access is denied.

select

    role_name,

    has_table_privilege(

        role_name,

        'public.administrator_status_history',

        'SELECT'

    ) as can_select,

    has_table_privilege(

        role_name,

        'public.administrator_status_history',

        'INSERT'

    ) as can_insert,

    has_table_privilege(

        role_name,

        'public.administrator_status_history',

        'UPDATE'

    ) as can_update,

    has_table_privilege(

        role_name,

        'public.administrator_status_history',

        'DELETE'

    ) as can_delete

from (

    values

        ('anon'),

        ('authenticated'),

        ('service_role')

) as roles(role_name);


-- 5. Confirm RPC privileges.

select

    role_name,

    has_function_privilege(

        role_name,

        'public.get_administrator_account_status(uuid)',

        'EXECUTE'

    ) as can_read_status,

    has_function_privilege(

        role_name,

        'public.get_administrator_status_history(uuid)',

        'EXECUTE'

    ) as can_read_history,

    has_function_privilege(

        role_name,

        'public.change_administrator_account_status(uuid,uuid,boolean,integer,integer,text)',

        'EXECUTE'

    ) as can_change_status

from (

    values

        ('anon'),

        ('authenticated'),

        ('service_role')

) as roles(role_name);


-- 6. Check mismatched activation flags.
-- Expected: no rows.

select

    membership.user_id,

    membership.role,

    profile.is_active
        as profile_active,

    membership.is_active
        as membership_active

from public.admin_memberships as membership

join public.profiles as profile

    on profile.id = membership.user_id

where profile.is_active
    is distinct from membership.is_active;


-- 7. Check prohibited self-management.
-- Expected: 0.

select count(*) as self_management_events

from public.administrator_status_history

where user_id = changed_by;


-- 8. Check protected administrator history.
-- Expected: 0.

select count(*) as protected_account_changes

from public.administrator_status_history

where role_at_change = 'SUPER_ADMIN';


-- 9. Check version integrity.
-- Expected: 0.

select count(*) as invalid_history_versions

from public.administrator_status_history

where new_version <> previous_version + 1;


-- 10. Check unchanged status history.
-- Expected: 0.

select count(*) as unchanged_status_events

from public.administrator_status_history

where previous_membership_active = new_active;


-- 11. Check active accounts with unresolved invitations.
-- Investigate any results.

select

    invitation.id,

    invitation.auth_user_id,

    invitation.status,

    membership.is_active

from public.administrator_invitations
    as invitation

join public.admin_memberships
    as membership

    on membership.user_id =
        invitation.auth_user_id

where invitation.status in (
    'PENDING',
    'SENT'
)

and membership.is_active = true;


-- 12. Check current status against latest recorded history.
-- Investigate any returned records.

with latest_history as (

    select distinct on (user_id)

        user_id,

        new_active,

        new_version

    from public.administrator_status_history

    order by
        user_id,
        new_version desc

)

select

    membership.user_id,

    membership.is_active,

    membership.status_version,

    history.new_active,

    history.new_version

from public.admin_memberships as membership

join latest_history as history

    on history.user_id =
        membership.user_id

where membership.is_active
    is distinct from history.new_active

or membership.status_version <>
    history.new_version;


-- 13. Confirm active super administrator count.
-- Expected: at least 1.

select count(*) as active_super_administrators

from public.admin_memberships as membership

join public.profiles as profile

    on profile.id = membership.user_id

where membership.role = 'SUPER_ADMIN'

and membership.is_active = true

and profile.is_active = true;


-- 14. Review account status history.

select

    history.id,

    history.user_id,

    history.role_at_change,

    history.previous_membership_active,

    history.new_active,

    history.previous_version,

    history.new_version,

    history.changed_by,

    history.created_at

from public.administrator_status_history
    as history

order by history.created_at desc

limit 20;