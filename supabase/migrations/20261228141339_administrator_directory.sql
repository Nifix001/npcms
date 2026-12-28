begin;

-- =====================================================
-- NPCMS PHASE 3.10.4
-- ADMINISTRATOR DIRECTORY
-- =====================================================


-- =====================================================
-- 1. DIRECTORY INDEXES
-- =====================================================

create index if not exists
    npcms_administrator_directory_role_state_idx

on public.admin_memberships (
    role,
    state_id
);


create index if not exists
    npcms_administrator_directory_active_idx

on public.admin_memberships (
    is_active
);


create index if not exists
    npcms_administrator_directory_name_idx

on public.profiles (
    lower(full_name),
    id
);


create index if not exists
    npcms_administrator_directory_invitation_idx

on public.administrator_invitations (
    auth_user_id,
    created_at desc,
    id desc
)

where auth_user_id is not null;


-- =====================================================
-- 2. SECURE ADMINISTRATOR DIRECTORY RPC
-- =====================================================

create or replace function
    public.get_administrator_directory(
        p_search text default null,
        p_role text default 'ALL',
        p_state text default 'ALL',
        p_status text default 'ALL',
        p_page integer default 1,
        p_page_size integer default 20
    )

returns jsonb

language plpgsql

stable

security definer

set search_path = ''

as $$
declare

    v_actor_id uuid := auth.uid();

    v_actor_role public.admin_role;

    v_actor_state_id uuid;

    v_search text :=
        lower(btrim(coalesce(p_search, '')));

    v_state_id uuid;

    v_result jsonb;

begin

    -- =================================================
    -- AUTHORIZATION
    -- =================================================

    if v_actor_id is null

        or not private.is_active_admin()
    then

        raise exception 'Access denied'

            using errcode = '42501';

    end if;


    v_actor_role :=
        private.current_admin_role();

    v_actor_state_id :=
        private.current_admin_state_id();


    if v_actor_role is null then

        raise exception 'Access denied'

            using errcode = '42501';

    end if;


    if v_actor_role = 'STATE_ADMIN' then

        if v_actor_state_id is null

            or not private.can_access_state(
                v_actor_state_id
            )
        then

            raise exception 'Access denied'

                using errcode = '42501';

        end if;

    end if;


    -- =================================================
    -- INPUT VALIDATION
    -- =================================================

    if char_length(v_search) > 100 then

        raise exception 'Search query is too long'

            using errcode = '22023';

    end if;


    if p_role is null

        or p_role not in (
            'ALL',
            'SUPER_ADMIN',
            'NATIONAL_ADMIN',
            'STATE_ADMIN'
        )
    then

        raise exception 'Invalid role filter'

            using errcode = '22023';

    end if;


    if p_status is null

        or p_status not in (
            'ALL',
            'ACTIVE',
            'INACTIVE',
            'INVITED'
        )
    then

        raise exception 'Invalid account status filter'

            using errcode = '22023';

    end if;


    if p_page is null

        or p_page < 1

        or p_page > 10000

        or p_page_size is null

        or p_page_size not in (
            10,
            20,
            50,
            100
        )
    then

        raise exception 'Invalid pagination'

            using errcode = '22023';

    end if;


    if p_state is null then

        raise exception 'Invalid state filter'

            using errcode = '22023';

    end if;


    if p_state not in (
        'ALL',
        'NATIONAL'
    )
    then

        begin

            v_state_id := p_state::uuid;

        exception

            when invalid_text_representation then

                raise exception 'Invalid state filter'

                    using errcode = '22023';

        end;

    end if;


    -- =================================================
    -- SCOPED DIRECTORY
    -- =================================================

    with scoped_administrators as materialized (

        select

            membership.user_id,

            profile.full_name,

            coalesce(
                auth_user.email,
                ''
            ) as email,

            membership.role,

            membership.state_id,

            state.name as state_name,

            profile.is_active
                as profile_active,

            membership.is_active
                as membership_active,

            membership.assignment_version,

            membership.created_at,

            greatest(
                membership.updated_at,
                profile.updated_at
            ) as updated_at,

            case

                when invitation.status in (
                    'PENDING',
                    'SENT'
                )

                and invitation.expires_at <= now()

                then 'EXPIRED'

                else invitation.status::text

            end as invitation_status,

            invitation.expires_at
                as invitation_expires_at,

            case

                when profile.is_active

                    and membership.is_active

                then 'ACTIVE'

                when invitation.status in (
                    'PENDING',
                    'SENT'
                )

                    and invitation.expires_at > now()

                then 'INVITED'

                else 'INACTIVE'

            end as account_status,

            private.can_manage_administrator(
                membership.user_id
            ) as can_manage,

            coalesce(

                invitation.status in (
                    'PENDING',
                    'SENT'
                ),

                false

            ) as has_unresolved_invitation

        from public.admin_memberships
            as membership

        join public.profiles
            as profile

            on profile.id =
                membership.user_id

        join auth.users
            as auth_user

            on auth_user.id =
                membership.user_id

        left join public.states
            as state

            on state.id =
                membership.state_id

        left join lateral (

            select

                item.status,

                item.expires_at

            from public.administrator_invitations
                as item

            where item.auth_user_id =
                membership.user_id

            order by
                item.created_at desc,
                item.id desc

            limit 1

        ) as invitation on true

        where private.can_view_administrator(
            membership.user_id
        )

    ),


    -- =================================================
    -- SUMMARY STATISTICS
    -- =================================================

    directory_summary as (

        select

            count(*) as total,

            count(*) filter (
                where account_status = 'ACTIVE'
            ) as active,

            count(*) filter (
                where account_status = 'INACTIVE'
            ) as inactive,

            count(*) filter (
                where account_status = 'INVITED'
            ) as invited,

            count(*) filter (
                where role = 'SUPER_ADMIN'
            ) as super_admins,

            count(*) filter (
                where role = 'NATIONAL_ADMIN'
            ) as national_admins,

            count(*) filter (
                where role = 'STATE_ADMIN'
            ) as state_admins

        from scoped_administrators

    ),


    -- =================================================
    -- SEARCH AND FILTERS
    -- =================================================

    filtered_administrators as materialized (

        select *

        from scoped_administrators
            as administrator

        where (

            v_search = ''

            or strpos(
                lower(administrator.full_name),
                v_search
            ) > 0

            or strpos(
                lower(administrator.email),
                v_search
            ) > 0

        )

        and (

            p_role = 'ALL'

            or administrator.role::text =
                p_role

        )

        and (

            p_state = 'ALL'

            or (

                p_state = 'NATIONAL'

                and administrator.state_id is null

            )

            or administrator.state_id =
                v_state_id

        )

        and (

            p_status = 'ALL'

            or administrator.account_status =
                p_status

        )

    ),


    -- =================================================
    -- PAGINATION
    -- =================================================

    filtered_count as (

        select count(*) as total

        from filtered_administrators

    ),


    pagination as (

        select

            total,

            greatest(

                1,

                ceil(
                    total::numeric /
                    p_page_size
                )::integer

            ) as total_pages,

            least(

                p_page,

                greatest(

                    1,

                    ceil(
                        total::numeric /
                        p_page_size
                    )::integer

                )

            ) as current_page

        from filtered_count

    ),


    paginated_administrators as (

        select administrator.*

        from filtered_administrators
            as administrator

        order by

            case administrator.role

                when 'SUPER_ADMIN' then 1

                when 'NATIONAL_ADMIN' then 2

                else 3

            end,

            lower(administrator.full_name),

            administrator.user_id

        limit p_page_size

        offset (

            select

                (current_page - 1) *
                p_page_size

            from pagination

        )

    ),


    -- =================================================
    -- STATE FILTER OPTIONS
    -- =================================================

    state_options as (

        select

            state.id,

            state.name,

            state.is_active

        from public.states as state

        where

            v_actor_role in (
                'SUPER_ADMIN',
                'NATIONAL_ADMIN'
            )

            or state.id =
                v_actor_state_id

    )


    -- =================================================
    -- BUILD RESPONSE
    -- =================================================

    select jsonb_build_object(

        'summary',

        (
            select jsonb_build_object(

                'total',
                total,

                'active',
                active,

                'inactive',
                inactive,

                'invited',
                invited,

                'superAdmins',
                super_admins,

                'nationalAdmins',
                national_admins,

                'stateAdmins',
                state_admins

            )

            from directory_summary
        ),

        'pagination',

        (
            select jsonb_build_object(

                'page',
                current_page,

                'pageSize',
                p_page_size,

                'total',
                total,

                'totalPages',
                total_pages

            )

            from pagination
        ),

        'states',

        coalesce(

            (
                select jsonb_agg(

                    jsonb_build_object(

                        'id',
                        id,

                        'name',
                        name,

                        'isActive',
                        is_active

                    )

                    order by name, id

                )

                from state_options
            ),

            '[]'::jsonb

        ),

        'administrators',

        coalesce(

            (
                select jsonb_agg(

                    jsonb_build_object(

                        'userId',
                        user_id,

                        'fullName',
                        full_name,

                        'email',
                        email,

                        'role',
                        role,

                        'stateId',
                        state_id,

                        'stateName',
                        state_name,

                        'profileActive',
                        profile_active,

                        'membershipActive',
                        membership_active,

                        'assignmentVersion',
                        assignment_version,

                        'status',
                        account_status,

                        'invitationStatus',
                        invitation_status,

                        'invitationExpiresAt',
                        invitation_expires_at,

                        'hasUnresolvedInvitation',
                        has_unresolved_invitation,

                        'canManage',
                        can_manage,

                        'createdAt',
                        created_at,

                        'updatedAt',
                        updated_at

                    )

                    order by

                        case role

                            when 'SUPER_ADMIN'
                                then 1

                            when 'NATIONAL_ADMIN'
                                then 2

                            else 3

                        end,

                        lower(full_name),

                        user_id

                )

                from paginated_administrators
            ),

            '[]'::jsonb

        )

    )

    into v_result;


    return v_result;

end;
$$;


-- =====================================================
-- 3. RPC SECURITY
-- =====================================================

revoke all on function
    public.get_administrator_directory(
        text,
        text,
        text,
        text,
        integer,
        integer
    )

from public, anon, authenticated, service_role;


grant execute on function
    public.get_administrator_directory(
        text,
        text,
        text,
        text,
        integer,
        integer
    )

to authenticated;


comment on function
    public.get_administrator_directory(
        text,
        text,
        text,
        text,
        integer,
        integer
    )

is 'Returns a scoped administrator directory with search, filters, statistics and pagination.';


commit;