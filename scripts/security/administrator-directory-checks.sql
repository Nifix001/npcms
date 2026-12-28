-- =====================================================
-- NPCMS PHASE 3.10.4
-- ADMINISTRATOR DIRECTORY SECURITY CHECKS
-- =====================================================


-- 1. Confirm directory RPC exists.

select

    namespace.nspname as schema_name,

    procedure.proname as function_name,

    procedure.prosecdef as security_definer,

    procedure.proconfig as function_configuration

from pg_proc as procedure

join pg_namespace as namespace

    on namespace.oid =
        procedure.pronamespace

where namespace.nspname = 'public'

and procedure.proname =
    'get_administrator_directory';


-- 2. Verify function privileges.

select

    role_name,

    has_function_privilege(

        role_name,

        'public.get_administrator_directory(text,text,text,text,integer,integer)',

        'EXECUTE'

    ) as can_execute

from (

    values

        ('anon'),

        ('authenticated'),

        ('service_role')

) as roles(role_name);


-- 3. Confirm auth.users is not directly readable
-- by ordinary application roles.

select

    role_name,

    has_table_privilege(

        role_name,

        'auth.users',

        'SELECT'

    ) as can_read_auth_users

from (

    values

        ('anon'),

        ('authenticated')

) as roles(role_name);


-- 4. Confirm directory indexes.

select

    tablename,

    indexname,

    indexdef

from pg_indexes

where schemaname = 'public'

and indexname like
    'npcms_administrator_directory_%'

order by indexname;


-- 5. Confirm membership integrity.
-- Expected: 0.

select count(*) as missing_profiles

from public.admin_memberships
    as membership

left join public.profiles
    as profile

    on profile.id =
        membership.user_id

where profile.id is null;


-- 6. Confirm authentication account integrity.
-- Expected: 0.

select count(*) as missing_auth_accounts

from public.admin_memberships
    as membership

left join auth.users
    as auth_user

    on auth_user.id =
        membership.user_id

where auth_user.id is null;


-- 7. Check state assignment integrity.
-- Expected: 0.

select count(*) as invalid_state_assignments

from public.admin_memberships
    as membership

where (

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


-- 8. Compare account statistics.

select

    count(*) as total_memberships,

    count(*) filter (

        where profile.is_active

        and membership.is_active

    ) as active_accounts,

    count(*) filter (

        where not (

            profile.is_active

            and membership.is_active

        )

    ) as non_active_accounts

from public.admin_memberships
    as membership

join public.profiles
    as profile

    on profile.id =
        membership.user_id;


-- 9. Identify mismatched activation flags.
-- Investigate any returned records.

select

    membership.user_id,

    profile.is_active
        as profile_active,

    membership.is_active
        as membership_active

from public.admin_memberships
    as membership

join public.profiles
    as profile

    on profile.id =
        membership.user_id

where profile.is_active
    is distinct from membership.is_active;


-- 10. Check for invitation provisioning attempts
-- without an associated administrator membership.

select

    invitation.status,

    count(*) as total

from public.administrator_invitations
    as invitation

left join public.admin_memberships
    as membership

    on membership.user_id =
        invitation.auth_user_id

where membership.user_id is null

group by invitation.status;