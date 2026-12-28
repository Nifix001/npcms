begin;

-- =====================================================
-- NPCMS PHASE 3.10.6
-- ADMINISTRATOR PROFILE MANAGEMENT
-- =====================================================

-- 1. Profile change history

create table public.administrator_profile_history (

    id uuid primary key
        default gen_random_uuid(),

    user_id uuid not null
        references public.profiles(id)
        on delete restrict,

    request_id uuid not null,

    previous_full_name text not null,

    new_full_name text not null,

    created_at timestamptz not null
        default now(),

    constraint administrator_profile_request_unique
        unique (user_id, request_id),

    constraint administrator_profile_name_changed
        check (
            previous_full_name <> new_full_name
        ),

    constraint administrator_profile_name_length
        check (
            char_length(btrim(new_full_name))
                between 2 and 150
        )
);


create index administrator_profile_history_user_idx

on public.administrator_profile_history (
    user_id,
    created_at desc
);


alter table public.administrator_profile_history
enable row level security;


revoke all privileges

on table public.administrator_profile_history

from public, anon, authenticated, service_role;


-- =====================================================
-- 2. Protect profile change history
-- =====================================================

create or replace function
    private.prevent_profile_history_mutation()

returns trigger
language plpgsql
set search_path = ''

as $$
begin

    raise exception 'Profile history is immutable'

        using errcode = '42501';

end;
$$;


create trigger administrator_profile_history_immutable

before update or delete

on public.administrator_profile_history

for each row

execute function
    private.prevent_profile_history_mutation();


-- =====================================================
-- 3. Retrieve authenticated administrator profile
-- =====================================================

create or replace function
    public.get_my_administrator_profile()

returns jsonb
language plpgsql
stable
security definer
set search_path = ''

as $$
declare

    v_user_id uuid := auth.uid();

    v_result jsonb;

begin

    if v_user_id is null

        or not coalesce(
            private.is_active_admin(),
            false
        )

    then

        raise exception 'Access denied'

            using errcode = '42501';

    end if;


    select jsonb_build_object(

        'userId',
        profile.id,

        'fullName',
        profile.full_name,

        'email',
        auth_user.email,

        'role',
        membership.role,

        'stateId',
        membership.state_id,

        'stateName',
        state.name,

        'isActive',
        profile.is_active
            and membership.is_active,

        'emailConfirmed',
        auth_user.email_confirmed_at
            is not null,

        'createdAt',
        profile.created_at,

        'updatedAt',
        profile.updated_at,

        'lastSignInAt',
        auth_user.last_sign_in_at

    )

    into v_result

    from public.profiles as profile

    join public.admin_memberships as membership

        on membership.user_id = profile.id

    join auth.users as auth_user

        on auth_user.id = profile.id

    left join public.states as state

        on state.id = membership.state_id

    where profile.id = v_user_id

    and profile.is_active = true

    and membership.is_active = true;


    if v_result is null then

        raise exception 'Profile unavailable'

            using errcode = '42501';

    end if;


    return v_result;

end;
$$;


-- =====================================================
-- 4. Secure personal profile update
-- =====================================================

create or replace function
    public.update_my_administrator_profile(

        p_request_id uuid,

        p_full_name text,

        p_expected_full_name text

    )

returns jsonb
language plpgsql
security definer
set search_path = ''

as $$
declare

    v_user_id uuid := auth.uid();

    v_full_name text :=
        btrim(p_full_name);

    v_profile public.profiles%rowtype;

    v_history
        public.administrator_profile_history%rowtype;

begin

    if v_user_id is null then

        raise exception 'Access denied'

            using errcode = '42501';

    end if;


    if p_request_id is null

        or v_full_name is null

        or p_expected_full_name is null

        or char_length(v_full_name)
            not between 2 and 150

        or v_full_name ~ '[[:cntrl:]]'

    then

        raise exception 'Invalid profile details'

            using errcode = '22023';

    end if;


    -- Coordinate with administrator management.

    perform pg_advisory_xact_lock(

        hashtextextended(
            'npcms:administrator-membership-management',
            0
        )

    );


    -- Lock membership before profile.

    perform membership.user_id

    from public.admin_memberships as membership

    where membership.user_id = v_user_id

    for update;


    select *

    into v_profile

    from public.profiles

    where id = v_user_id

    for update;


    if not found

        or not coalesce(
            private.is_active_admin(),
            false
        )

    then

        raise exception 'Access denied'

            using errcode = '42501';

    end if;


    -- Idempotent request handling.

    select *

    into v_history

    from public.administrator_profile_history

    where user_id = v_user_id

    and request_id = p_request_id;


    if found then

        if v_history.new_full_name <> v_full_name

            or v_history.previous_full_name <>
                p_expected_full_name

        then

            raise exception 'Request conflict'

                using errcode = '23505';

        end if;


        return jsonb_build_object(

            'userId',
            v_user_id,

            'fullName',
            v_history.new_full_name,

            'changed',
            true,

            'reused',
            true

        );

    end if;


    -- Detect concurrent changes.

    if v_profile.full_name <>
        p_expected_full_name

    then

        raise exception 'Profile details have changed'

            using errcode = '55000';

    end if;


    -- Avoid unnecessary updates.

    if v_profile.full_name = v_full_name then

        return jsonb_build_object(

            'userId',
            v_user_id,

            'fullName',
            v_full_name,

            'changed',
            false,

            'reused',
            false

        );

    end if;


    -- Only full_name can be modified.

    update public.profiles

    set

        full_name = v_full_name,

        updated_at = now()

    where id = v_user_id;


    -- Record the change in the same transaction.

    insert into public.administrator_profile_history (

        user_id,

        request_id,

        previous_full_name,

        new_full_name

    )

    values (

        v_user_id,

        p_request_id,

        v_profile.full_name,

        v_full_name

    );


    return jsonb_build_object(

        'userId',
        v_user_id,

        'fullName',
        v_full_name,

        'changed',
        true,

        'reused',
        false

    );

end;
$$;


-- =====================================================
-- 5. Retrieve personal profile change history
-- =====================================================

create or replace function
    public.get_my_administrator_profile_history()

returns jsonb
language plpgsql
stable
security definer
set search_path = ''

as $$
declare

    v_user_id uuid := auth.uid();

    v_result jsonb;

begin

    if v_user_id is null

        or not coalesce(
            private.is_active_admin(),
            false
        )

    then

        raise exception 'Access denied'

            using errcode = '42501';

    end if;


    select coalesce(

        jsonb_agg(

            jsonb_build_object(

                'id',
                history.id,

                'previousFullName',
                history.previous_full_name,

                'newFullName',
                history.new_full_name,

                'createdAt',
                history.created_at

            )

            order by
                history.created_at desc,
                history.id desc

        ),

        '[]'::jsonb

    )

    into v_result

    from (

        select *

        from public.administrator_profile_history

        where user_id = v_user_id

        order by created_at desc, id desc

        limit 50

    ) as history;


    return v_result;

end;
$$;


-- =====================================================
-- 6. Function permissions
-- =====================================================

revoke all on function
    private.prevent_profile_history_mutation()

from public, anon, authenticated, service_role;


revoke all on function
    public.get_my_administrator_profile()

from public, anon, authenticated, service_role;


revoke all on function
    public.update_my_administrator_profile(
        uuid,
        text,
        text
    )

from public, anon, authenticated, service_role;


revoke all on function
    public.get_my_administrator_profile_history()

from public, anon, authenticated, service_role;


grant execute on function
    public.get_my_administrator_profile()

to authenticated;


grant execute on function
    public.update_my_administrator_profile(
        uuid,
        text,
        text
    )

to authenticated;


grant execute on function
    public.get_my_administrator_profile_history()

to authenticated;


commit;