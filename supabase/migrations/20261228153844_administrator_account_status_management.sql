begin;

-- =====================================================
-- NPCMS PHASE 3.10.5
-- ADMINISTRATOR ACCOUNT STATUS MANAGEMENT
-- =====================================================

-- 1. Account status version

alter table public.admin_memberships
add column status_version integer
    not null default 1
    check (status_version >= 1);


create or replace function
    private.update_administrator_status_version()

returns trigger
language plpgsql
set search_path = ''

as $$
begin

    if new.is_active
        is distinct from old.is_active
    then

        new.status_version :=
            old.status_version + 1;

    else

        new.status_version :=
            old.status_version;

    end if;

    return new;

end;
$$;


create trigger administrator_status_version_trigger

before update
on public.admin_memberships
for each row

execute function
    private.update_administrator_status_version();


-- =====================================================
-- 2. Account status history
-- =====================================================

create table public.administrator_status_history (

    id uuid primary key
        default gen_random_uuid(),

    request_id uuid not null,

    user_id uuid not null
        references public.profiles(id)
        on delete restrict,

    changed_by uuid not null
        references public.profiles(id)
        on delete restrict,

    role_at_change public.admin_role not null,

    state_id_at_change uuid
        references public.states(id)
        on delete restrict,

    previous_profile_active boolean not null,

    previous_membership_active boolean not null,

    new_active boolean not null,

    previous_version integer not null,

    new_version integer not null,

    assignment_version integer not null,

    reason text not null,

    created_at timestamptz not null
        default now(),

    constraint administrator_status_request_unique
        unique (changed_by, request_id),

    constraint administrator_status_history_no_self_change
        check (user_id <> changed_by),

    constraint administrator_status_history_protected_role
        check (role_at_change <> 'SUPER_ADMIN'),

    constraint administrator_status_history_reason_check
        check (
            char_length(btrim(reason))
                between 1 and 500
        ),

    constraint administrator_status_history_version_check
        check (
            previous_version >= 1

            and new_version =
                previous_version + 1

            and assignment_version >= 1
        ),

    constraint administrator_status_history_scope_check
        check (
            (
                role_at_change = 'STATE_ADMIN'
                and state_id_at_change is not null
            )

            or (
                role_at_change = 'NATIONAL_ADMIN'
                and state_id_at_change is null
            )
        ),

    constraint administrator_status_history_change_check
        check (
            previous_membership_active
                is distinct from new_active
        ),

    constraint administrator_status_history_version_unique
        unique (user_id, new_version)
);


create index administrator_status_history_user_idx

on public.administrator_status_history (
    user_id,
    created_at desc
);


create index administrator_status_history_actor_idx

on public.administrator_status_history (
    changed_by,
    created_at desc
);


alter table public.administrator_status_history
enable row level security;


revoke all privileges

on table public.administrator_status_history

from public, anon, authenticated, service_role;


-- =====================================================
-- 3. Protect history from modification
-- =====================================================

create or replace function
    private.prevent_administrator_status_history_mutation()

returns trigger
language plpgsql
set search_path = ''

as $$
begin

    raise exception 'Account status history is immutable'

        using errcode = '42501';

end;
$$;


create trigger administrator_status_history_immutable

before update or delete
on public.administrator_status_history
for each row

execute function
    private.prevent_administrator_status_history_mutation();


-- =====================================================
-- 4. Determine whether activation is permitted
-- =====================================================

create or replace function
    private.can_activate_administrator_account(
        p_user_id uuid
    )

returns boolean
language sql
stable
security definer
set search_path = ''

as $$

    select exists (

        select 1

        from public.admin_memberships as membership

        join auth.users as auth_user

            on auth_user.id = membership.user_id

        where membership.user_id = p_user_id

        and membership.role in (
            'NATIONAL_ADMIN',
            'STATE_ADMIN'
        )

        and auth_user.email_confirmed_at is not null

        and coalesce(
            auth_user.banned_until <= now(),
            true
        )

        and (

            membership.role = 'NATIONAL_ADMIN'

            or exists (

                select 1

                from public.states as state

                where state.id = membership.state_id

                and state.is_active = true
            )

        )

        and not exists (

            select 1

            from public.administrator_invitations
                as invitation

            where invitation.auth_user_id = p_user_id

            and invitation.status <> 'ACCEPTED'

        )

        and (

            auth_user.invited_at is null

            or exists (

                select 1

                from public.administrator_invitations
                    as invitation

                where invitation.auth_user_id =
                    p_user_id

                and invitation.status = 'ACCEPTED'

            )

        )

    );

$$;


-- =====================================================
-- 5. Retrieve account status details
-- =====================================================

create or replace function
    public.get_administrator_account_status(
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

    if not coalesce(
        private.can_manage_administrator(p_user_id),
        false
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

        'profileActive',
        profile.is_active,

        'membershipActive',
        membership.is_active,

        'statusVersion',
        membership.status_version,

        'assignmentVersion',
        membership.assignment_version,

        'canActivate',
        private.can_activate_administrator_account(
            membership.user_id
        ),

        'hasUnresolvedInvitation',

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

    from public.admin_memberships as membership

    join public.profiles as profile

        on profile.id = membership.user_id

    left join public.states as state

        on state.id = membership.state_id

    where membership.user_id = p_user_id;


    if v_result is null then

        raise exception 'Administrator unavailable'

            using errcode = '42501';

    end if;

    return v_result;

end;
$$;


-- =====================================================
-- 6. Transactional activation and deactivation
-- =====================================================

create or replace function
    public.change_administrator_account_status(
        p_request_id uuid,
        p_user_id uuid,
        p_active boolean,
        p_expected_status_version integer,
        p_expected_assignment_version integer,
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

    v_membership public.admin_memberships%rowtype;

    v_profile public.profiles%rowtype;

    v_history public.administrator_status_history%rowtype;

    v_new_version integer;

begin

    -- Validate inputs.

    if v_actor_id is null

        or p_user_id is null

        or p_request_id is null

        or p_active is null

        or p_expected_status_version is null

        or p_expected_status_version < 1

        or p_expected_assignment_version is null

        or p_expected_assignment_version < 1

        or v_reason is null

        or char_length(v_reason)
            not between 1 and 500

    then

        raise exception 'Invalid status change request'

            using errcode = '22023';

    end if;


    if v_actor_id = p_user_id then

        raise exception 'Self-management denied'

            using errcode = '42501';

    end if;


    -- Use the same advisory lock as Phase 3.10.3.

    perform pg_advisory_xact_lock(

        hashtextextended(
            'npcms:administrator-membership-management',
            0
        )

    );


    -- Lock existing invitation records first.

    perform invitation.id

    from public.administrator_invitations
        as invitation

    where invitation.auth_user_id = p_user_id

    order by invitation.id

    for update;


    -- Lock actor and target memberships.

    perform membership.user_id

    from public.admin_memberships as membership

    where membership.user_id in (
        v_actor_id,
        p_user_id
    )

    order by membership.user_id

    for update;


    -- Lock actor and target profiles.

    perform profile.id

    from public.profiles as profile

    where profile.id in (
        v_actor_id,
        p_user_id
    )

    order by profile.id

    for update;


    -- Recheck authorization after obtaining locks.

    if not coalesce(
        private.can_manage_administrator(p_user_id),
        false
    )
    then

        raise exception 'Access denied'

            using errcode = '42501';

    end if;


    -- Recover a previously completed identical request.

    select *

    into v_history

    from public.administrator_status_history

    where changed_by = v_actor_id

    and request_id = p_request_id;


    if found then

        if v_history.user_id <> p_user_id

            or v_history.new_active <> p_active

            or v_history.previous_version <>
                p_expected_status_version

            or v_history.assignment_version <>
                p_expected_assignment_version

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

            'active',
            v_history.new_active,

            'statusVersion',
            v_history.new_version,

            'reused',
            true

        );

    end if;


    select *

    into strict v_membership

    from public.admin_memberships

    where user_id = p_user_id;


    select *

    into strict v_profile

    from public.profiles

    where id = p_user_id;


    -- Explicitly protect super administrators.

    if v_membership.role = 'SUPER_ADMIN' then

        raise exception 'Protected administrator'

            using errcode = '42501';

    end if;


    -- Reject stale status or assignment information.

    if v_membership.status_version <>
        p_expected_status_version

        or v_membership.assignment_version <>
            p_expected_assignment_version

    then

        raise exception 'Administrator details have changed'

            using errcode = '55000';

    end if;


    -- Inconsistent legacy records require investigation.

    if v_profile.is_active
        is distinct from v_membership.is_active

    then

        raise exception 'Account status requires reconciliation'

            using errcode = '55000';

    end if;


    -- Pending invitations must be resolved separately.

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

        raise exception 'Invitation must be resolved first'

            using errcode = '55000';

    end if;


    if v_membership.is_active = p_active then

        raise exception 'Account status is unchanged'

            using errcode = '22023';

    end if;


    -- Additional activation requirements.

    if p_active then

        if v_membership.role = 'STATE_ADMIN' then

            perform state.id

            from public.states as state

            where state.id = v_membership.state_id

            and state.is_active = true

            for share;

            if not found then

                raise exception 'Assigned state is unavailable'

                    using errcode = '55000';

            end if;

        end if;


        if not private.can_activate_administrator_account(
            p_user_id
        )
        then

            raise exception 'Account cannot be activated'

                using errcode = '55000';

        end if;

    end if;


    -- Update both application access flags.

    update public.admin_memberships

    set

        is_active = p_active,

        updated_at = now()

    where user_id = p_user_id

    returning status_version

    into v_new_version;


    update public.profiles

    set

        is_active = p_active,

        updated_at = now()

    where id = p_user_id;


    -- Record the status change in the same transaction.

    insert into public.administrator_status_history (

        request_id,

        user_id,

        changed_by,

        role_at_change,

        state_id_at_change,

        previous_profile_active,

        previous_membership_active,

        new_active,

        previous_version,

        new_version,

        assignment_version,

        reason

    )

    values (

        p_request_id,

        p_user_id,

        v_actor_id,

        v_membership.role,

        v_membership.state_id,

        v_profile.is_active,

        v_membership.is_active,

        p_active,

        v_membership.status_version,

        v_new_version,

        v_membership.assignment_version,

        v_reason

    )

    returning *

    into v_history;


    return jsonb_build_object(

        'historyId',
        v_history.id,

        'userId',
        p_user_id,

        'active',
        p_active,

        'statusVersion',
        v_new_version,

        'reused',
        false

    );

end;
$$;


-- =====================================================
-- 7. Retrieve account status history
-- =====================================================

create or replace function
    public.get_administrator_status_history(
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

    if not coalesce(
        private.can_manage_administrator(p_user_id),
        false
    )
    then

        raise exception 'Access denied'

            using errcode = '42501';

    end if;


    select coalesce(

        jsonb_agg(

            item

            order by created_at desc, id desc

        ),

        '[]'::jsonb

    )

    into v_result

    from (

        select

            history.id,

            history.created_at,

            jsonb_build_object(

                'id',
                history.id,

                'userId',
                history.user_id,

                'previousActive',
                history.previous_membership_active,

                'newActive',
                history.new_active,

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

            ) as item

        from public.administrator_status_history
            as history

        join public.profiles as actor

            on actor.id = history.changed_by

        where history.user_id = p_user_id

        order by
            history.created_at desc,
            history.id desc

        limit 100

    ) as records;


    return v_result;

end;
$$;


-- =====================================================
-- 8. Function privileges
-- =====================================================

revoke all on function
    private.update_administrator_status_version()

from public, anon, authenticated, service_role;


revoke all on function
    private.prevent_administrator_status_history_mutation()

from public, anon, authenticated, service_role;


revoke all on function
    private.can_activate_administrator_account(uuid)

from public, anon, authenticated, service_role;


revoke all on function
    public.get_administrator_account_status(uuid)

from public, anon, authenticated, service_role;


revoke all on function
    public.get_administrator_status_history(uuid)

from public, anon, authenticated, service_role;


revoke all on function
    public.change_administrator_account_status(
        uuid,
        uuid,
        boolean,
        integer,
        integer,
        text
    )

from public, anon, authenticated, service_role;


grant execute on function
    public.get_administrator_account_status(uuid)

to authenticated;


grant execute on function
    public.get_administrator_status_history(uuid)

to authenticated;


grant execute on function
    public.change_administrator_account_status(
        uuid,
        uuid,
        boolean,
        integer,
        integer,
        text
    )

to authenticated;


commit;