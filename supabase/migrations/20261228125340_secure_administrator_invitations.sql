begin;

-- =====================================================
-- NPCMS PHASE 3.10.2
-- SECURE ADMINISTRATOR INVITATIONS
-- =====================================================

create type public.administrator_invitation_status
as enum (
    'PENDING',
    'SENT',
    'ACCEPTED',
    'FAILED',
    'EXPIRED',
    'CANCELLED'
);


-- =====================================================
-- 1. INVITATION TABLE
-- =====================================================

create table public.administrator_invitations (

    id uuid primary key
        default gen_random_uuid(),

    request_id uuid not null,

    email text not null,

    full_name text not null,

    role public.admin_role not null,

    state_id uuid
        references public.states(id)
        on delete restrict,

    status public.administrator_invitation_status
        not null default 'PENDING',

    invited_by uuid not null
        references public.profiles(id)
        on delete restrict,

    auth_user_id uuid
        references auth.users(id)
        on delete restrict,

    error_code text,

    created_at timestamptz
        not null default now(),

    updated_at timestamptz
        not null default now(),

    sent_at timestamptz,

    accepted_at timestamptz,

    expires_at timestamptz
        not null default (
            now() + interval '24 hours'
        ),

    constraint administrator_invitation_request_unique
        unique (invited_by, request_id),

    constraint administrator_invitation_email_check
        check (
            email = lower(btrim(email))
            and char_length(email)
                between 3 and 254
        ),

    constraint administrator_invitation_name_check
        check (
            char_length(btrim(full_name))
                between 2 and 150
        ),

    constraint administrator_invitation_role_check
        check (
            (
                role = 'STATE_ADMIN'
                and state_id is not null
            )
            or
            (
                role = 'NATIONAL_ADMIN'
                and state_id is null
            )
        ),

    constraint administrator_invitation_expiry_check
        check (expires_at > created_at),

    constraint administrator_invitation_sent_check
        check (
            status not in ('SENT', 'ACCEPTED')
            or (
                auth_user_id is not null
                and sent_at is not null
            )
        ),

    constraint administrator_invitation_acceptance_check
        check (
            status <> 'ACCEPTED'
            or accepted_at is not null
        )
);


-- Prevent concurrent invitations to the same email.

create unique index
    administrator_invitations_active_email_idx

on public.administrator_invitations(email)

where status in (
    'PENDING',
    'SENT'
);


create index
    administrator_invitations_invited_by_idx

on public.administrator_invitations(
    invited_by,
    created_at desc
);


create index
    administrator_invitations_state_idx

on public.administrator_invitations(
    state_id,
    created_at desc
);


-- =====================================================
-- 2. ROW LEVEL SECURITY
-- =====================================================

alter table public.administrator_invitations
    enable row level security;

revoke all privileges
    on table public.administrator_invitations
    from public, anon, authenticated;

grant select
    on table public.administrator_invitations
    to authenticated;


create policy administrator_invitation_read_policy

on public.administrator_invitations

for select

to authenticated

using (
    private.is_active_admin()

    and (
        private.current_admin_role()
            = 'SUPER_ADMIN'

        or (
            private.current_admin_role()
                = 'NATIONAL_ADMIN'

            and role = 'STATE_ADMIN'
        )
    )
);


-- =====================================================
-- 3. RESERVE AN INVITATION
-- =====================================================

create or replace function
    public.reserve_administrator_invitation(
        p_request_id uuid,
        p_email text,
        p_full_name text,
        p_role public.admin_role,
        p_state_id uuid
    )
returns jsonb

language plpgsql

security definer

set search_path = ''

as $$
declare

    v_actor_id uuid := auth.uid();

    v_email text :=
        lower(btrim(p_email));

    v_full_name text :=
        btrim(p_full_name);

    v_invitation
        public.administrator_invitations%rowtype;

begin

    if v_actor_id is null
        or not private.is_active_admin()
    then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    if not private.can_assign_administrator_role(
        p_role,
        p_state_id
    )
    then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    if p_request_id is null
        or v_email is null
        or char_length(v_email)
            not between 3 and 254
        or v_email !~
            '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
        or v_full_name is null
        or char_length(v_full_name)
            not between 2 and 150
    then
        raise exception 'Invalid invitation details'
            using errcode = '22023';
    end if;

    -- Serialize requests for the same email.

    perform pg_advisory_xact_lock(
        hashtextextended(
            'npcms:administrator-invitation:'
                || v_email,
            0
        )
    );

    select *

    into v_invitation

    from public.administrator_invitations

    where invited_by = v_actor_id

    and request_id = p_request_id;

    if found then

        if v_invitation.email <> v_email

            or v_invitation.full_name <>
                v_full_name

            or v_invitation.role <> p_role

            or v_invitation.state_id
                is distinct from p_state_id
        then
            raise exception 'Request conflict'
                using errcode = '23505';
        end if;

        return jsonb_build_object(
            'invitationId',
            v_invitation.id,

            'status',
            v_invitation.status,

            'reused',
            true
        );

    end if;

    -- Existing authentication users must not
    -- be silently promoted into administrators.

    if exists (
        select 1

        from auth.users

        where lower(email) = v_email
    )
    then
        raise exception 'Account unavailable'
            using errcode = '23505';
    end if;

    -- Expire previous unsent reservations.

    update public.administrator_invitations

    set
        status = 'EXPIRED',

        updated_at = now()

    where email = v_email

    and status = 'PENDING'

    and expires_at <= now()

    and auth_user_id is null;

    -- Limit invitations per actor.

    if (
        select count(*)

        from public.administrator_invitations

        where invited_by = v_actor_id

        and created_at >
            now() - interval '1 hour'
    ) >= 20
    then
        raise exception 'Invitation limit reached'
            using errcode = '55000';
    end if;

    insert into public.administrator_invitations (
        request_id,
        email,
        full_name,
        role,
        state_id,
        invited_by
    )
    values (
        p_request_id,
        v_email,
        v_full_name,
        p_role,
        p_state_id,
        v_actor_id
    )

    returning *

    into v_invitation;

    return jsonb_build_object(
        'invitationId',
        v_invitation.id,

        'status',
        v_invitation.status,

        'reused',
        false
    );

end;
$$;


revoke all on function
    public.reserve_administrator_invitation(
        uuid,
        text,
        text,
        public.admin_role,
        uuid
    )
from public, anon, authenticated, service_role;

grant execute on function
    public.reserve_administrator_invitation(
        uuid,
        text,
        text,
        public.admin_role,
        uuid
    )
to authenticated;


-- =====================================================
-- 4. PROVISION INVITED ADMINISTRATOR
-- =====================================================

create or replace function
    public.complete_administrator_invitation(
        p_invitation_id uuid,
        p_actor_id uuid,
        p_auth_user_id uuid
    )
returns jsonb

language plpgsql

security definer

set search_path = ''

as $$
declare

    v_invitation
        public.administrator_invitations%rowtype;

    v_auth_user auth.users%rowtype;

begin

    -- Re-establish the original actor's identity
    -- for the existing authorization functions.

    perform set_config(
        'request.jwt.claim.sub',
        p_actor_id::text,
        true
    );

    perform set_config(
        'request.jwt.claims',
        jsonb_build_object(
            'sub', p_actor_id,
            'role', 'authenticated'
        )::text,
        true
    );

    select *

    into v_invitation

    from public.administrator_invitations

    where id = p_invitation_id

    for update;

    if not found

        or v_invitation.invited_by <>
            p_actor_id

        or not private.can_assign_administrator_role(
            v_invitation.role,
            v_invitation.state_id
        )
    then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    if v_invitation.status = 'SENT'

        and v_invitation.auth_user_id =
            p_auth_user_id
    then

        return jsonb_build_object(
            'invitationId',
            v_invitation.id,

            'userId',
            p_auth_user_id,

            'status',
            'SENT'
        );

    end if;

    if v_invitation.status <> 'PENDING'

        or v_invitation.expires_at <= now()
    then
        raise exception 'Invitation unavailable'
            using errcode = '55000';
    end if;

    select *

    into v_auth_user

    from auth.users

    where id = p_auth_user_id

    for update;

    if not found

        or lower(v_auth_user.email)
            is distinct from v_invitation.email

        or (
            v_auth_user.raw_user_meta_data
                ->> 'npcms_invitation_id'
        ) is distinct from
            v_invitation.id::text

        or v_auth_user.invited_at is null
    then
        raise exception 'Invalid invited account'
            using errcode = '22023';
    end if;

    -- Never replace an existing membership.

    if exists (
        select 1

        from public.admin_memberships

        where user_id = p_auth_user_id
    )
    then
        raise exception 'Account unavailable'
            using errcode = '23505';
    end if;

    insert into public.profiles (
        id,
        full_name,
        is_active
    )
    values (
        p_auth_user_id,
        v_invitation.full_name,
        false
    )

    on conflict (id) do update

    set
        full_name = excluded.full_name,

        is_active = false,

        updated_at = now();

    -- Keep the membership inactive until
    -- invitation acceptance.

    insert into public.admin_memberships (
        user_id,
        role,
        state_id,
        is_active
    )
    values (
        p_auth_user_id,
        v_invitation.role,
        v_invitation.state_id,
        false
    );

    update public.administrator_invitations

    set
        auth_user_id = p_auth_user_id,

        status = 'SENT',

        sent_at = now(),

        updated_at = now(),

        error_code = null

    where id = p_invitation_id;

    return jsonb_build_object(
        'invitationId',
        p_invitation_id,

        'userId',
        p_auth_user_id,

        'status',
        'SENT'
    );

end;
$$;


revoke all on function
    public.complete_administrator_invitation(
        uuid,
        uuid,
        uuid
    )
from public, anon, authenticated, service_role;

grant execute on function
    public.complete_administrator_invitation(
        uuid,
        uuid,
        uuid
    )
to service_role;


-- =====================================================
-- 5. RECORD FAILED INVITATIONS
-- =====================================================

create or replace function
    public.fail_administrator_invitation(
        p_invitation_id uuid,
        p_actor_id uuid,
        p_error_code text,
        p_auth_user_id uuid default null
    )
returns void

language plpgsql

security definer

set search_path = ''

as $$
begin

    if p_error_code is null

        or p_error_code not in (
            'AUTH_INVITATION_FAILED',
            'PROVISIONING_FAILED',
            'UNEXPECTED_FAILURE'
        )
    then
        raise exception 'Invalid failure code'
            using errcode = '22023';
    end if;

    update public.administrator_invitations

    set
        status = 'FAILED',

        error_code = p_error_code,

        auth_user_id = p_auth_user_id,

        updated_at = now()

    where id = p_invitation_id

    and invited_by = p_actor_id

    and status = 'PENDING';

end;
$$;


revoke all on function
    public.fail_administrator_invitation(
        uuid,
        uuid,
        text,
        uuid
    )
from public, anon, authenticated, service_role;

grant execute on function
    public.fail_administrator_invitation(
        uuid,
        uuid,
        text,
        uuid
    )
to service_role;


-- =====================================================
-- 6. ACCEPT AN INVITATION
-- =====================================================

create or replace function
    public.accept_administrator_invitation()
returns boolean

language plpgsql

security definer

set search_path = ''

as $$
declare

    v_user_id uuid := auth.uid();

    v_invitation
        public.administrator_invitations%rowtype;

begin

    if v_user_id is null then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    select *

    into v_invitation

    from public.administrator_invitations

    where auth_user_id = v_user_id

    and status = 'SENT'

    order by created_at desc

    limit 1

    for update;

    if not found then
        return false;
    end if;

    if v_invitation.expires_at <= now()
    then
        return false;
    end if;

    if not exists (
        select 1

        from auth.users

        where id = v_user_id

        and email_confirmed_at is not null

        and lower(email) =
            v_invitation.email

        and invited_at is not null
    )
    then
        return false;
    end if;

    if v_invitation.role = 'STATE_ADMIN'

        and not exists (
            select 1

            from public.states

            where id = v_invitation.state_id

            and is_active = true
        )
    then
        return false;
    end if;

    update public.admin_memberships

    set
        is_active = true,

        updated_at = now()

    where user_id = v_user_id

    and role = v_invitation.role

    and state_id is not distinct from
        v_invitation.state_id

    and is_active = false;

    if not found then
        return false;
    end if;

    update public.profiles

    set
        is_active = true,

        updated_at = now()

    where id = v_user_id;

    if not found then
        raise exception 'Profile unavailable'
            using errcode = '55000';
    end if;

    update public.administrator_invitations

    set
        status = 'ACCEPTED',

        accepted_at = now(),

        updated_at = now()

    where id = v_invitation.id;

    return true;

end;
$$;


revoke all on function
    public.accept_administrator_invitation()
from public, anon, authenticated, service_role;

grant execute on function
    public.accept_administrator_invitation()
to authenticated;

commit;