-- =====================================================
-- NPCMS PHASE 3.10.2
-- ADMINISTRATOR INVITATION SECURITY CHECKS
-- READ-ONLY
-- =====================================================


-- 1. Confirm RLS.

select
    tablename,
    rowsecurity

from pg_tables

where schemaname = 'public'

and tablename =
    'administrator_invitations';


-- 2. Confirm direct table permissions.

select
    role_name,

    has_table_privilege(
        role_name,
        'public.administrator_invitations',
        'SELECT'
    ) as can_select,

    has_table_privilege(
        role_name,
        'public.administrator_invitations',
        'INSERT'
    ) as can_insert,

    has_table_privilege(
        role_name,
        'public.administrator_invitations',
        'UPDATE'
    ) as can_update,

    has_table_privilege(
        role_name,
        'public.administrator_invitations',
        'DELETE'
    ) as can_delete

from (
    values
        ('anon'),
        ('authenticated')
) as roles(role_name);


-- 3. Invitation status distribution.

select
    status,
    count(*) as total

from public.administrator_invitations

group by status

order by status;


-- 4. Duplicate active invitations.
-- Expected: no rows.

select
    email,
    count(*) as total

from public.administrator_invitations

where status in (
    'PENDING',
    'SENT'
)

group by email

having count(*) > 1;


-- 5. Invalid invitation roles.
-- Expected: 0.

select count(*) as invalid_invitation_roles

from public.administrator_invitations

where role = 'SUPER_ADMIN'

or (
    role = 'STATE_ADMIN'

    and state_id is null
)

or (
    role = 'NATIONAL_ADMIN'

    and state_id is not null
);


-- 6. Sent invitations with active accounts.
-- Expected: 0.

select count(*) as premature_activations

from public.administrator_invitations
    as invitation

join public.admin_memberships
    as membership

    on membership.user_id =
        invitation.auth_user_id

join public.profiles
    as profile

    on profile.id =
        invitation.auth_user_id

where invitation.status = 'SENT'

and (
    membership.is_active

    or profile.is_active
);


-- 7. Sent invitations missing provisioning.
-- Expected: 0.

select count(*) as incomplete_provisioning

from public.administrator_invitations
    as invitation

left join public.admin_memberships
    as membership

    on membership.user_id =
        invitation.auth_user_id

left join public.profiles
    as profile

    on profile.id =
        invitation.auth_user_id

where invitation.status = 'SENT'

and (
    membership.user_id is null

    or profile.id is null
);


-- 8. Failed invitations requiring recovery.

select
    id,
    status,
    error_code,
    auth_user_id,
    created_at,
    updated_at

from public.administrator_invitations

where status = 'FAILED'

order by created_at desc;


-- 9. Stale pending invitations.

select
    id,
    created_at,
    expires_at

from public.administrator_invitations

where status = 'PENDING'

and created_at <
    now() - interval '15 minutes';


-- 10. Expired unaccepted invitations.

select count(*) as expired_invitations

from public.administrator_invitations

where status in (
    'PENDING',
    'SENT'
)

and expires_at <= now();


-- 11. Provisioning RPC permissions.

select
    role_name,

    has_function_privilege(
        role_name,

        'public.complete_administrator_invitation(uuid,uuid,uuid)',

        'EXECUTE'
    ) as can_provision,

    has_function_privilege(
        role_name,

        'public.fail_administrator_invitation(uuid,uuid,text,uuid)',

        'EXECUTE'
    ) as can_record_failure

from (
    values
        ('anon'),
        ('authenticated'),
        ('service_role')
) as roles(role_name);


-- 12. Invitation acceptance permissions.

select
    role_name,

    has_function_privilege(
        role_name,

        'public.accept_administrator_invitation()',

        'EXECUTE'
    ) as can_accept

from (
    values
        ('anon'),
        ('authenticated'),
        ('service_role')
) as roles(role_name);