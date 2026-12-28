begin;

-- =====================================================
-- NPCMS PHASE 3.10.1
-- ADMINISTRATOR MANAGEMENT AUTHORIZATION FOUNDATION
-- =====================================================


-- =====================================================
-- 1. PROTECT EXISTING ADMINISTRATOR TABLES
-- =====================================================

alter table public.profiles
    enable row level security;

alter table public.admin_memberships
    enable row level security;

-- Administrative changes must be performed through
-- explicitly authorized backend operations.

revoke all privileges
    on table public.profiles
    from public, anon, authenticated;

revoke all privileges
    on table public.admin_memberships
    from public, anon, authenticated;

-- Preserve existing authentication/profile reads.

grant select
    on table public.profiles
    to authenticated;

grant select
    on table public.admin_memberships
    to authenticated;


-- =====================================================
-- 2. ADMINISTRATOR DIRECTORY ACCESS
-- =====================================================

create or replace function
    private.can_view_administrator(
        p_target_user_id uuid
    )
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select coalesce(

        private.is_active_admin()

        and exists (
            select 1

            from public.admin_memberships
                as target

            where target.user_id =
                p_target_user_id

            and (
                private.current_admin_role()
                    in (
                        'SUPER_ADMIN',
                        'NATIONAL_ADMIN'
                    )

                or (
                    private.current_admin_role()
                        = 'STATE_ADMIN'

                    and target.role =
                        'STATE_ADMIN'

                    and target.state_id =
                        private.current_admin_state_id()

                    and private.can_access_state(
                        target.state_id
                    )
                )
            )
        ),

        false
    );
$$;


-- =====================================================
-- 3. ROLE ASSIGNMENT AUTHORIZATION
-- =====================================================

create or replace function
    private.can_assign_administrator_role(
        p_target_role public.admin_role,
        p_target_state_id uuid
    )
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select coalesce(

        private.is_active_admin()

        and case

            when p_target_role =
                'STATE_ADMIN'

            then (
                private.current_admin_role()
                    in (
                        'SUPER_ADMIN',
                        'NATIONAL_ADMIN'
                    )

                and p_target_state_id
                    is not null

                and exists (
                    select 1

                    from public.states

                    where id =
                        p_target_state_id

                    and is_active = true
                )
            )

            when p_target_role =
                'NATIONAL_ADMIN'

            then (
                private.current_admin_role()
                    = 'SUPER_ADMIN'

                and p_target_state_id
                    is null
            )

            else false

        end,

        false
    );
$$;


-- =====================================================
-- 4. EXISTING ADMINISTRATOR MANAGEMENT
-- =====================================================

create or replace function
    private.can_manage_administrator(
        p_target_user_id uuid
    )
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select coalesce(

        private.is_active_admin()

        -- No administrator can manage their own
        -- administrative role or activation.

        and p_target_user_id <> auth.uid()

        and exists (
            select 1

            from public.admin_memberships
                as target

            where target.user_id =
                p_target_user_id

            and (
                (
                    private.current_admin_role()
                        = 'SUPER_ADMIN'

                    and target.role in (
                        'NATIONAL_ADMIN',
                        'STATE_ADMIN'
                    )
                )

                or (
                    private.current_admin_role()
                        = 'NATIONAL_ADMIN'

                    and target.role =
                        'STATE_ADMIN'
                )
            )
        ),

        false
    );
$$;


-- =====================================================
-- 5. PROTECT PRIVATE AUTHORIZATION FUNCTIONS
-- =====================================================

revoke all
    on function private.can_view_administrator(uuid)
    from public, anon, authenticated, service_role;

revoke all
    on function private.can_assign_administrator_role(
        public.admin_role,
        uuid
    )
    from public, anon, authenticated, service_role;

revoke all
    on function private.can_manage_administrator(uuid)
    from public, anon, authenticated, service_role;


-- =====================================================
-- 6. AUTHENTICATED MANAGEMENT CAPABILITIES RPC
-- =====================================================

create or replace function
    public.get_administrator_management_access()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_role public.admin_role;

    v_state_id uuid;

begin

    if auth.uid() is null
        or not private.is_active_admin()
    then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    v_role :=
        private.current_admin_role();

    v_state_id :=
        private.current_admin_state_id();

    if v_role is null then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    if v_role = 'STATE_ADMIN' then

        if v_state_id is null
            or not private.can_access_state(
                v_state_id
            )
        then
            raise exception 'Access denied'
                using errcode = '42501';
        end if;

    end if;

    return jsonb_build_object(

        'actorId',
        auth.uid(),

        'role',
        v_role,

        'stateId',
        v_state_id,

        'canViewAdministrators',
        true,

        'canViewNationally',
        v_role in (
            'SUPER_ADMIN',
            'NATIONAL_ADMIN'
        ),

        'canManageStateAdministrators',
        v_role in (
            'SUPER_ADMIN',
            'NATIONAL_ADMIN'
        ),

        'canManageNationalAdministrators',
        v_role = 'SUPER_ADMIN',

        'canManageSuperAdministrators',
        false,

        'canManageOwnMembership',
        false
    );

end;
$$;

revoke all
    on function
        public.get_administrator_management_access()
    from public, anon, authenticated, service_role;

grant execute
    on function
        public.get_administrator_management_access()
    to authenticated;


-- =====================================================
-- 7. ADMINISTRATOR TARGET ACCESS RPC
-- =====================================================

create or replace function
    public.get_administrator_target_access(
        p_target_user_id uuid
    )
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin

    if auth.uid() is null
        or not private.is_active_admin()
    then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    if not private.can_view_administrator(
        p_target_user_id
    )
    then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    return jsonb_build_object(

        'targetUserId',
        p_target_user_id,

        'canView',
        true,

        'canManage',
        private.can_manage_administrator(
            p_target_user_id
        )
    );

end;
$$;

revoke all
    on function
        public.get_administrator_target_access(uuid)
    from public, anon, authenticated, service_role;

grant execute
    on function
        public.get_administrator_target_access(uuid)
    to authenticated;

commit;