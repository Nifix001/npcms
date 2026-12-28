begin;

-- =====================================================
-- NPCMS PHASE 3.10.3
-- ADMINISTRATOR ROLE AND STATE ASSIGNMENT
-- =====================================================


-- =====================================================
-- 1. MEMBERSHIP ASSIGNMENT VERSION
-- =====================================================

alter table public.admin_memberships

add column assignment_version integer
    not null default 1

check (assignment_version >= 1);


-- Automatically increment the assignment version
-- whenever a role or state assignment changes.

create or replace function
    private.update_administrator_assignment_version()
returns trigger

language plpgsql

set search_path = ''

as $$
begin

    if new.role is distinct from old.role

        or new.state_id
            is distinct from old.state_id
    then

        new.assignment_version :=
            old.assignment_version + 1;

    else

        new.assignment_version :=
            old.assignment_version;

    end if;

    return new;

end;
$$;


create trigger administrator_assignment_version_trigger

before update

on public.admin_memberships

for each row

execute function
    private.update_administrator_assignment_version();


-- =====================================================
-- 2. ASSIGNMENT HISTORY TABLE
-- =====================================================

create table public.administrator_assignment_history (

    id uuid primary key
        default gen_random_uuid(),

    request_id uuid not null,

    user_id uuid not null

        references public.profiles(id)

        on delete restrict,

    previous_role public.admin_role
        not null,

    previous_state_id uuid

        references public.states(id)

        on delete restrict,

    new_role public.admin_role
        not null,

    new_state_id uuid

        references public.states(id)

        on delete restrict,

    previous_version integer
        not null,

    new_version integer
        not null,

    reason text not null,

    changed_by uuid not null

        references public.profiles(id)

        on delete restrict,

    created_at timestamptz
        not null default now(),

    constraint administrator_assignment_request_unique

        unique (changed_by, request_id),

    constraint administrator_assignment_version_unique

        unique (user_id, new_version),

    constraint administrator_assignment_reason_check

        check (
            char_length(btrim(reason))
                between 1 and 500
        ),

    constraint administrator_assignment_version_check

        check (
            previous_version >= 1

            and new_version =
                previous_version + 1
        ),

    constraint administrator_assignment_no_self_change

        check (user_id <> changed_by),

    constraint administrator_assignment_previous_role_check

        check (
            (
                previous_role = 'STATE_ADMIN'

                and previous_state_id
                    is not null
            )

            or (
                previous_role = 'NATIONAL_ADMIN'

                and previous_state_id
                    is null
            )
        ),

    constraint administrator_assignment_new_role_check

        check (
            (
                new_role = 'STATE_ADMIN'

                and new_state_id
                    is not null
            )

            or (
                new_role = 'NATIONAL_ADMIN'

                and new_state_id
                    is null
            )
        ),

    constraint administrator_assignment_actual_change

        check (
            previous_role <> new_role

            or previous_state_id
                is distinct from new_state_id
        )
);


create index administrator_assignment_history_user_idx

on public.administrator_assignment_history (
    user_id,
    created_at desc
);


create index administrator_assignment_history_actor_idx

on public.administrator_assignment_history (
    changed_by,
    created_at desc
);


-- =====================================================
-- 3. PROTECT ASSIGNMENT HISTORY
-- =====================================================

alter table public.administrator_assignment_history

enable row level security;


revoke all privileges

on table public.administrator_assignment_history

from public, anon, authenticated, service_role;


-- History is accessible through a scoped RPC,
-- not direct table queries.


create or replace function
    private.prevent_administrator_assignment_history_mutation()

returns trigger

language plpgsql

set search_path = ''

as $$
begin

    raise exception 'Assignment history is immutable'

        using errcode = '42501';

end;
$$;


create trigger administrator_assignment_history_immutable

before update or delete

on public.administrator_assignment_history

for each row

execute function
    private.prevent_administrator_assignment_history_mutation();


-- =====================================================
-- 4. READ CURRENT ADMINISTRATOR ASSIGNMENT
-- =====================================================

create or replace function
    public.get_administrator_assignment(
        p_user_id uuid
    )

returns jsonb

language plpgsql

stable

security definer

set search_path = ''

as $$
declare

    v_result jsonb;

begin

    if not private.can_manage_administrator(
        p_user_id
    )
    then

        raise exception 'Access denied'

            using errcode = '42501';

    end if;


    select jsonb_build_object(

        'userId',
        membership.user_id,

        'fullName',
        profile.full_name,

        'role',
        membership.role,

        'stateId',
        membership.state_id,

        'stateName',
        state.name,

        'assignmentVersion',
        membership.assignment_version,

        'profileActive',
        profile.is_active,

        'membershipActive',
        membership.is_active,

        'hasPendingInvitation',

        exists (
            select 1

            from public.administrator_invitations
                as invitation

            where invitation.auth_user_id =
                membership.user_id

            and invitation.status in (
                'PENDING',
                'SENT'
            )
        )

    )

    into v_result

    from public.admin_memberships
        as membership

    join public.profiles
        as profile

        on profile.id =
            membership.user_id

    left join public.states
        as state

        on state.id =
            membership.state_id

    where membership.user_id =
        p_user_id;


    if v_result is null then

        raise exception 'Administrator unavailable'

            using errcode = '42501';

    end if;

    return v_result;

end;
$$;


-- =====================================================
-- 5. TRANSACTIONAL ASSIGNMENT CHANGE
-- =====================================================

create or replace function
    public.change_administrator_assignment(
        p_request_id uuid,
        p_user_id uuid,
        p_new_role public.admin_role,
        p_new_state_id uuid,
        p_expected_version integer,
        p_reason text
    )

returns jsonb

language plpgsql

security definer

set search_path = ''

as $$
declare

    v_actor_id uuid := auth.uid();

    v_reason text := btrim(p_reason);

    v_target public.admin_memberships%rowtype;

    v_history
        public.administrator_assignment_history%rowtype;

    v_new_version integer;

begin

    if v_actor_id is null

        or p_user_id is null

        or p_request_id is null

        or p_expected_version is null

        or p_expected_version < 1

        or v_reason is null

        or char_length(v_reason)
            not between 1 and 500
    then

        raise exception 'Invalid assignment request'

            using errcode = '22023';

    end if;


    if v_actor_id = p_user_id then

        raise exception 'Self-management denied'

            using errcode = '42501';

    end if;


    -- Serialize assignment operations.
    -- Administrator mutations are infrequent,
    -- so a global transaction lock is acceptable.

    perform pg_advisory_xact_lock(
        hashtextextended(
            'npcms:administrator-membership-management',
            0
        )
    );


    -- Lock actor and target memberships
    -- in deterministic order.

    perform membership.user_id

    from public.admin_memberships
        as membership

    where membership.user_id in (
        v_actor_id,
        p_user_id
    )

    order by membership.user_id

    for update;


    -- Lock the associated profiles.

    perform profile.id

    from public.profiles as profile

    where profile.id in (
        v_actor_id,
        p_user_id
    )

    order by profile.id

    for update;


    -- Authorization must be checked after locking.

    if not private.can_manage_administrator(
        p_user_id
    )

        or not private.can_assign_administrator_role(
            p_new_role,
            p_new_state_id
        )
    then

        raise exception 'Access denied'

            using errcode = '42501';

    end if;


    -- Lock the destination state against
    -- concurrent deactivation.

    if p_new_role = 'STATE_ADMIN' then

        perform state.id

        from public.states as state

        where state.id =
            p_new_state_id

        and state.is_active = true

        for share;

        if not found then

            raise exception 'State unavailable'

                using errcode = '22023';

        end if;

    end if;


    -- Recover an identical completed request.

    select *

    into v_history

    from public.administrator_assignment_history

    where changed_by = v_actor_id

    and request_id = p_request_id;


    if found then

        if v_history.user_id <> p_user_id

            or v_history.new_role <> p_new_role

            or v_history.new_state_id
                is distinct from p_new_state_id

            or v_history.previous_version <>
                p_expected_version

            or v_history.reason <> v_reason
        then

            raise exception 'Request conflict'

                using errcode = '23505';

        end if;


        return jsonb_build_object(

            'historyId',
            v_history.id,

            'userId',
            v_history.user_id,

            'role',
            v_history.new_role,

            'stateId',
            v_history.new_state_id,

            'assignmentVersion',
            v_history.new_version,

            'reused',
            true
        );

    end if;


    select *

    into v_target

    from public.admin_memberships

    where user_id = p_user_id;


    if not found then

        raise exception 'Administrator unavailable'

            using errcode = '42501';

    end if;


    -- Prevent stale browser sessions from
    -- overwriting a newer assignment.

    if v_target.assignment_version <>
        p_expected_version
    then

        raise exception 'Assignment has changed. Refresh and retry.'

            using errcode = '55000';

    end if;


    -- Do not change assignments associated
    -- with unfinished invitations.

    if exists (
        select 1

        from public.administrator_invitations

        where auth_user_id = p_user_id

        and status in (
            'PENDING',
            'SENT'
        )
    )
    then

        raise exception 'Invitation acceptance required'

            using errcode = '55000';

    end if;


    -- Prevent meaningless history entries.

    if v_target.role = p_new_role

        and v_target.state_id
            is not distinct from p_new_state_id
    then

        raise exception 'Assignment is unchanged'

            using errcode = '22023';

    end if;


    update public.admin_memberships

    set

        role = p_new_role,

        state_id = p_new_state_id,

        updated_at = now()

    where user_id = p_user_id

    returning assignment_version

    into v_new_version;


    insert into public.administrator_assignment_history (

        request_id,

        user_id,

        previous_role,

        previous_state_id,

        new_role,

        new_state_id,

        previous_version,

        new_version,

        reason,

        changed_by

    )

    values (

        p_request_id,

        p_user_id,

        v_target.role,

        v_target.state_id,

        p_new_role,

        p_new_state_id,

        v_target.assignment_version,

        v_new_version,

        v_reason,

        v_actor_id

    )

    returning *

    into v_history;


    return jsonb_build_object(

        'historyId',
        v_history.id,

        'userId',
        p_user_id,

        'role',
        p_new_role,

        'stateId',
        p_new_state_id,

        'assignmentVersion',
        v_new_version,

        'reused',
        false
    );

end;
$$;


-- =====================================================
-- 6. ASSIGNMENT HISTORY RPC
-- =====================================================

create or replace function
    public.get_administrator_assignment_history(
        p_user_id uuid
    )

returns jsonb

language plpgsql

stable

security definer

set search_path = ''

as $$
declare

    v_result jsonb;

begin

    -- Restrict historical state information
    -- to authorized account managers.

    if not private.can_manage_administrator(
        p_user_id
    )
    then

        raise exception 'Access denied'

            using errcode = '42501';

    end if;


    select coalesce(

        jsonb_agg(
            history_item

            order by created_at desc, history_id desc
        ),

        '[]'::jsonb

    )

    into v_result

    from (

        select

            history.id as history_id,

            history.created_at,

            jsonb_build_object(

                'id',
                history.id,

                'userId',
                history.user_id,

                'previousRole',
                history.previous_role,

                'previousStateId',
                history.previous_state_id,

                'previousStateName',
                previous_state.name,

                'newRole',
                history.new_role,

                'newStateId',
                history.new_state_id,

                'newStateName',
                new_state.name,

                'previousVersion',
                history.previous_version,

                'newVersion',
                history.new_version,

                'reason',
                history.reason,

                'changedBy',
                history.changed_by,

                'changedByName',
                actor.full_name,

                'createdAt',
                history.created_at

            ) as history_item

        from public.administrator_assignment_history
            as history

        left join public.states
            as previous_state

            on previous_state.id =
                history.previous_state_id

        left join public.states
            as new_state

            on new_state.id =
                history.new_state_id

        join public.profiles
            as actor

            on actor.id =
                history.changed_by

        where history.user_id =
            p_user_id

        order by
            history.created_at desc,
            history.id desc

        limit 100

    ) as records;


    return v_result;

end;
$$;


-- =====================================================
-- 7. FUNCTION PRIVILEGES
-- =====================================================

revoke all on function
    private.update_administrator_assignment_version()

from public, anon, authenticated, service_role;


revoke all on function
    private.prevent_administrator_assignment_history_mutation()

from public, anon, authenticated, service_role;


revoke all on function
    public.get_administrator_assignment(uuid)

from public, anon, authenticated, service_role;


revoke all on function
    public.get_administrator_assignment_history(uuid)

from public, anon, authenticated, service_role;


revoke all on function
    public.change_administrator_assignment(
        uuid,
        uuid,
        public.admin_role,
        uuid,
        integer,
        text
    )

from public, anon, authenticated, service_role;


grant execute on function
    public.get_administrator_assignment(uuid)

to authenticated;


grant execute on function
    public.get_administrator_assignment_history(uuid)

to authenticated;


grant execute on function
    public.change_administrator_assignment(
        uuid,
        uuid,
        public.admin_role,
        uuid,
        integer,
        text
    )

to authenticated;

commit;