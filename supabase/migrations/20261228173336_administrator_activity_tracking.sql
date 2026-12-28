begin;

-- =====================================================
-- NPCMS PHASE 3.10.7
-- ADMINISTRATOR ACTIVITY TRACKING
-- =====================================================


-- =====================================================
-- 1. Activity event types
-- =====================================================

create type public.administrator_activity_type as enum (

    'INVITATION_CREATED',

    'INVITATION_STATUS_CHANGED',

    'ACCOUNT_CREATED',

    'ROLE_CHANGED',

    'STATE_REASSIGNED',

    'ACCOUNT_ACTIVATED',

    'ACCOUNT_DEACTIVATED',

    'PROFILE_UPDATED'

);


-- =====================================================
-- 2. Activity records
-- =====================================================

create table public.administrator_activity_logs (

    id uuid primary key
        default gen_random_uuid(),

    activity_type
        public.administrator_activity_type
        not null,

    actor_user_id uuid,

    actor_name text,

    actor_role public.admin_role,

    target_user_id uuid,

    target_name text,

    target_role public.admin_role,

    previous_target_role public.admin_role,

    target_state_id uuid,

    previous_target_state_id uuid,

    source_table text not null,

    source_record_id uuid,

    details jsonb not null
        default '{}'::jsonb,

    created_at timestamptz not null
        default clock_timestamp(),

    constraint administrator_activity_details_object
        check (
            jsonb_typeof(details) = 'object'
        ),

    constraint administrator_activity_details_size
        check (
            octet_length(details::text) <= 8192
        ),

    constraint administrator_activity_source_valid
        check (
            source_table in (
                'administrator_invitations',
                'admin_memberships',
                'profiles'
            )
        )

);


-- =====================================================
-- 3. Activity indexes
-- =====================================================

create index administrator_activity_created_idx

on public.administrator_activity_logs (
    created_at desc,
    id desc
);


create index administrator_activity_type_idx

on public.administrator_activity_logs (
    activity_type,
    created_at desc
);


create index administrator_activity_actor_idx

on public.administrator_activity_logs (
    actor_user_id,
    created_at desc
);


create index administrator_activity_target_idx

on public.administrator_activity_logs (
    target_user_id,
    created_at desc
);


create index administrator_activity_state_idx

on public.administrator_activity_logs (
    target_state_id,
    created_at desc
);


-- =====================================================
-- 4. Protect the activity table
-- =====================================================

alter table public.administrator_activity_logs

enable row level security;


revoke all privileges

on table public.administrator_activity_logs

from public, anon, authenticated, service_role;


create or replace function
    private.prevent_administrator_activity_mutation()

returns trigger

language plpgsql

set search_path = ''

as $$
begin

    raise exception
        'Administrator activity records are immutable'

        using errcode = '42501';

end;
$$;


create trigger administrator_activity_immutable

before update or delete

on public.administrator_activity_logs

for each row

execute function
    private.prevent_administrator_activity_mutation();


-- =====================================================
-- 5. Internal activity recording function
-- =====================================================

create or replace function
    private.record_administrator_activity(

        p_activity_type
            public.administrator_activity_type,

        p_target_user_id uuid,

        p_target_name text,

        p_target_role public.admin_role,

        p_previous_target_role public.admin_role,

        p_target_state_id uuid,

        p_previous_target_state_id uuid,

        p_source_table text,

        p_source_record_id uuid,

        p_details jsonb

    )

returns void

language plpgsql

security definer

set search_path = ''

as $$
declare

    v_actor_id uuid := auth.uid();

    v_actor_name text;

    v_actor_role public.admin_role;

    v_target_name text := p_target_name;

begin

    if v_actor_id is not null then

        select

            profile.full_name,

            membership.role

        into

            v_actor_name,

            v_actor_role

        from public.profiles as profile

        left join public.admin_memberships
            as membership

            on membership.user_id = profile.id

        where profile.id = v_actor_id;

    end if;


    if v_target_name is null

        and p_target_user_id is not null

    then

        select full_name

        into v_target_name

        from public.profiles

        where id = p_target_user_id;

    end if;


    insert into public.administrator_activity_logs (

        activity_type,

        actor_user_id,

        actor_name,

        actor_role,

        target_user_id,

        target_name,

        target_role,

        previous_target_role,

        target_state_id,

        previous_target_state_id,

        source_table,

        source_record_id,

        details

    )

    values (

        p_activity_type,

        v_actor_id,

        v_actor_name,

        v_actor_role,

        p_target_user_id,

        v_target_name,

        p_target_role,

        p_previous_target_role,

        p_target_state_id,

        p_previous_target_state_id,

        p_source_table,

        p_source_record_id,

        coalesce(p_details, '{}'::jsonb)

    );

end;
$$;


-- =====================================================
-- 6. Invitation activity tracking
-- =====================================================

create or replace function
    private.track_administrator_invitation_activity()

returns trigger

language plpgsql

security definer

set search_path = ''

as $$
begin

    if TG_OP = 'INSERT' then

        perform private.record_administrator_activity(

            'INVITATION_CREATED',

            new.auth_user_id,

            new.full_name,

            new.role,

            null,

            new.state_id,

            null,

            'administrator_invitations',

            new.id,

            jsonb_build_object(

                'status',
                new.status

            )

        );

    elsif TG_OP = 'UPDATE' then

        if old.status is distinct from new.status then

            perform private.record_administrator_activity(

                'INVITATION_STATUS_CHANGED',

                new.auth_user_id,

                new.full_name,

                new.role,

                old.role,

                new.state_id,

                old.state_id,

                'administrator_invitations',

                new.id,

                jsonb_build_object(

                    'previousStatus',
                    old.status,

                    'newStatus',
                    new.status

                )

            );

        end if;

    end if;


    return new;

end;
$$;


create trigger track_administrator_invitation_activity

after insert or update

on public.administrator_invitations

for each row

execute function
    private.track_administrator_invitation_activity();


-- =====================================================
-- 7. Membership activity tracking
-- =====================================================

create or replace function
    private.track_administrator_membership_activity()

returns trigger

language plpgsql

security definer

set search_path = ''

as $$
begin

    if TG_OP = 'INSERT' then

        perform private.record_administrator_activity(

            'ACCOUNT_CREATED',

            new.user_id,

            null,

            new.role,

            null,

            new.state_id,

            null,

            'admin_memberships',

            new.user_id,

            jsonb_build_object(

                'membershipActive',
                new.is_active

            )

        );

        return new;

    end if;


    -- Role change

    if old.role is distinct from new.role then

        perform private.record_administrator_activity(

            'ROLE_CHANGED',

            new.user_id,

            null,

            new.role,

            old.role,

            new.state_id,

            old.state_id,

            'admin_memberships',

            new.user_id,

            jsonb_build_object(

                'previousRole',
                old.role,

                'newRole',
                new.role

            )

        );

    end if;


    -- State reassignment

    if old.state_id is distinct from new.state_id then

        perform private.record_administrator_activity(

            'STATE_REASSIGNED',

            new.user_id,

            null,

            new.role,

            old.role,

            new.state_id,

            old.state_id,

            'admin_memberships',

            new.user_id,

            jsonb_build_object(

                'previousStateId',
                old.state_id,

                'newStateId',
                new.state_id

            )

        );

    end if;


    -- Membership activation/deactivation

    if old.is_active is distinct from new.is_active then

        perform private.record_administrator_activity(

            case

                when new.is_active = true

                then 'ACCOUNT_ACTIVATED'
                    ::public.administrator_activity_type

                else 'ACCOUNT_DEACTIVATED'
                    ::public.administrator_activity_type

            end,

            new.user_id,

            null,

            new.role,

            old.role,

            new.state_id,

            old.state_id,

            'admin_memberships',

            new.user_id,

            jsonb_build_object(

                'previousActive',
                old.is_active,

                'newActive',
                new.is_active,

                'scope',
                'MEMBERSHIP'

            )

        );

    end if;


    return new;

end;
$$;


create trigger track_administrator_membership_activity

after insert or update

on public.admin_memberships

for each row

execute function
    private.track_administrator_membership_activity();


-- =====================================================
-- 8. Profile activity tracking
-- =====================================================

create or replace function
    private.track_administrator_profile_activity()

returns trigger

language plpgsql

security definer

set search_path = ''

as $$
declare

    v_role public.admin_role;

    v_state_id uuid;

begin

    select

        role,

        state_id

    into

        v_role,

        v_state_id

    from public.admin_memberships

    where user_id = new.id;


    -- Ignore profiles without administrator membership.

    if not found then

        return new;

    end if;


    if old.full_name is distinct from new.full_name then

        perform private.record_administrator_activity(

            'PROFILE_UPDATED',

            new.id,

            new.full_name,

            v_role,

            v_role,

            v_state_id,

            v_state_id,

            'profiles',

            new.id,

            jsonb_build_object(

                'field',
                'full_name'

            )

        );

    end if;


    -- Track profile-level activation changes separately.

    if old.is_active is distinct from new.is_active then

        perform private.record_administrator_activity(

            case

                when new.is_active = true

                then 'ACCOUNT_ACTIVATED'
                    ::public.administrator_activity_type

                else 'ACCOUNT_DEACTIVATED'
                    ::public.administrator_activity_type

            end,

            new.id,

            new.full_name,

            v_role,

            v_role,

            v_state_id,

            v_state_id,

            'profiles',

            new.id,

            jsonb_build_object(

                'previousActive',
                old.is_active,

                'newActive',
                new.is_active,

                'scope',
                'PROFILE'

            )

        );

    end if;


    return new;

end;
$$;


create trigger track_administrator_profile_activity

after update

on public.profiles

for each row

execute function
    private.track_administrator_profile_activity();


-- =====================================================
-- 9. Activity visibility policy
-- =====================================================

create or replace function
    private.can_view_administrator_activity(

        p_actor_user_id uuid,

        p_target_user_id uuid,

        p_target_role public.admin_role,

        p_previous_target_role public.admin_role

    )

returns boolean

language plpgsql

stable

security definer

set search_path = ''

as $$
declare

    v_user_id uuid := auth.uid();

    v_role public.admin_role :=
        private.current_admin_role();

begin

    if v_user_id is null

        or not coalesce(
            private.is_active_admin(),
            false
        )

    then

        return false;

    end if;


    if v_role = 'SUPER_ADMIN' then

        return true;

    end if;


    -- Administrators may view their own account activity.

    if p_target_user_id = v_user_id then

        return true;

    end if;


    if v_role = 'NATIONAL_ADMIN' then

        return coalesce(

            p_target_role = 'STATE_ADMIN'

            and (

                p_previous_target_role is null

                or p_previous_target_role = 'STATE_ADMIN'

            ),

            false

        );

    end if;


    -- A state administrator cannot browse other accounts.

    return false;

end;
$$;


-- =====================================================
-- 10. Retrieve filtered activity records
-- =====================================================

create or replace function
    public.get_administrator_activity(

        p_search text default null,

        p_activity_type text default null,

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

    v_search text :=
        nullif(btrim(p_search), '');

    v_type
        public.administrator_activity_type;

    v_offset integer;

    v_result jsonb;

begin

    if auth.uid() is null

        or not coalesce(
            private.is_active_admin(),
            false
        )

    then

        raise exception 'Access denied'

            using errcode = '42501';

    end if;


    if p_page is null

        or p_page_size is null

        or p_page not between 1 and 10000

        or p_page_size not between 1 and 100

        or char_length(
            coalesce(v_search, '')
        ) > 100

    then

        raise exception 'Invalid activity filters'

            using errcode = '22023';

    end if;


    if p_activity_type is not null then

        if not exists (

            select 1

            from unnest(
                enum_range(
                    null::public.administrator_activity_type
                )
            ) as activity(value)

            where value::text = p_activity_type

        ) then

            raise exception 'Invalid activity type'

                using errcode = '22023';

        end if;

        v_type :=
            p_activity_type
                ::public.administrator_activity_type;

    end if;


    v_offset :=
        (p_page - 1) * p_page_size;


    with scoped_activity as materialized (

        select activity.*

        from public.administrator_activity_logs
            as activity

        where private.can_view_administrator_activity(

            activity.actor_user_id,

            activity.target_user_id,

            activity.target_role,

            activity.previous_target_role

        )

    ),

    filtered_activity as materialized (

        select activity.*

        from scoped_activity as activity

        where (

            v_type is null

            or activity.activity_type = v_type

        )

        and (

            v_search is null

            or strpos(

                lower(
                    coalesce(activity.actor_name, '')
                ),

                lower(v_search)

            ) > 0

            or strpos(

                lower(
                    coalesce(activity.target_name, '')
                ),

                lower(v_search)

            ) > 0

        )

    ),

    page_records as (

        select *

        from filtered_activity

        order by created_at desc, id desc

        limit p_page_size

        offset v_offset

    )

    select jsonb_build_object(

        'records',

        coalesce(

            (

                select jsonb_agg(

                    jsonb_build_object(

                        'id',
                        activity.id,

                        'activityType',
                        activity.activity_type,

                        'actorUserId',
                        activity.actor_user_id,

                        'actorName',
                        activity.actor_name,

                        'actorRole',
                        activity.actor_role,

                        'targetUserId',
                        activity.target_user_id,

                        'targetName',
                        activity.target_name,

                        'targetRole',
                        activity.target_role,

                        'targetStateName',
                        target_state.name,

                        'previousTargetStateName',
                        previous_state.name,

                        'sourceTable',
                        activity.source_table,

                        'details',
                        activity.details,

                        'createdAt',
                        activity.created_at

                    )

                    order by

                        activity.created_at desc,

                        activity.id desc

                )

                from page_records as activity

                left join public.states
                    as target_state

                    on target_state.id =
                        activity.target_state_id

                left join public.states
                    as previous_state

                    on previous_state.id =
                        activity.previous_target_state_id

            ),

            '[]'::jsonb

        ),

        'total',

        (

            select count(*)

            from filtered_activity

        ),

        'page',
        p_page,

        'pageSize',
        p_page_size,

        'summary',

        (

            select jsonb_build_object(

                'total',

                count(*),

                'invitations',

                count(*) filter (

                    where activity_type in (

                        'INVITATION_CREATED',

                        'INVITATION_STATUS_CHANGED'

                    )

                ),

                'assignmentChanges',

                count(*) filter (

                    where activity_type in (

                        'ROLE_CHANGED',

                        'STATE_REASSIGNED'

                    )

                ),

                'accountStatusChanges',

                count(*) filter (

                    where activity_type in (

                        'ACCOUNT_ACTIVATED',

                        'ACCOUNT_DEACTIVATED'

                    )

                ),

                'profileUpdates',

                count(*) filter (

                    where activity_type =
                        'PROFILE_UPDATED'

                ),

                'last24Hours',

                count(*) filter (

                    where created_at >=
                        now() - interval '24 hours'

                )

            )

            from scoped_activity

        )

    )

    into v_result;


    return v_result;

end;
$$;


-- =====================================================
-- 11. Restrict internal function execution
-- =====================================================

revoke all on function
    private.prevent_administrator_activity_mutation()

from public, anon, authenticated, service_role;


revoke all on function
    private.record_administrator_activity(

        public.administrator_activity_type,

        uuid,

        text,

        public.admin_role,

        public.admin_role,

        uuid,

        uuid,

        text,

        uuid,

        jsonb

    )

from public, anon, authenticated, service_role;


revoke all on function
    private.track_administrator_invitation_activity()

from public, anon, authenticated, service_role;


revoke all on function
    private.track_administrator_membership_activity()

from public, anon, authenticated, service_role;


revoke all on function
    private.track_administrator_profile_activity()

from public, anon, authenticated, service_role;


revoke all on function
    private.can_view_administrator_activity(

        uuid,

        uuid,

        public.admin_role,

        public.admin_role

    )

from public, anon, authenticated, service_role;


revoke all on function
    public.get_administrator_activity(

        text,

        text,

        integer,

        integer

    )

from public, anon, authenticated, service_role;


grant execute on function
    public.get_administrator_activity(

        text,

        text,

        integer,

        integer

    )

to authenticated;


commit;