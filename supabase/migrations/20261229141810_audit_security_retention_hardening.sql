begin;

-- =====================================================
-- NPCMS PHASE 3.11.9
-- AUDIT SECURITY AND RETENTION HARDENING
-- =====================================================


-- =====================================================
-- 1. Harden administrator history visibility
-- =====================================================

create or replace function
private.can_view_normalized_admin_audit(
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

    v_actor_id uuid;

    v_actor_role public.admin_role;

    v_current_target_role public.admin_role;

begin

    v_actor_id := auth.uid();

    v_actor_role := private.current_admin_role();

    if v_actor_id is null
        or v_actor_role is null
    then
        return false;
    end if;

    if v_actor_role = 'SUPER_ADMIN' then
        return true;
    end if;

    -- Administrators may inspect their own history.

    if p_target_user_id = v_actor_id then
        return true;
    end if;

    if v_actor_role <> 'NATIONAL_ADMIN' then
        return false;
    end if;

    -- Restrict historical role transitions.

    if p_target_role is distinct from
        'STATE_ADMIN'::public.admin_role
    then
        return false;
    end if;

    if p_previous_target_role is not null
        and p_previous_target_role <> 'STATE_ADMIN'
    then
        return false;
    end if;

    -- Invitations may not yet have a target user.

    if p_target_user_id is null then
        return true;
    end if;

    -- Also evaluate the current target role.
    -- Historical state administrator activity
    -- becomes restricted after promotion.

    select m.role
    into v_current_target_role
    from public.admin_memberships m
    where m.user_id = p_target_user_id;

    return coalesce(
        v_current_target_role = 'STATE_ADMIN',
        false
    );

end;
$$;


-- =====================================================
-- 2. Harden native authentication visibility
-- =====================================================

create or replace view
private.visible_authentication_audit_history
as

select history.*

from private.authentication_audit_history history

where private.current_admin_role() is not null

and history.actor_user_id is not null

and exists (

    select 1

    from public.admin_memberships membership

    where membership.user_id =
        history.actor_user_id

)

and (

    private.current_admin_role() = 'SUPER_ADMIN'

    or history.actor_user_id = auth.uid()

);


-- =====================================================
-- 3. Harden centralized audit visibility
-- =====================================================

create or replace function
private.can_view_centralized_audit(
    p_module public.audit_module,
    p_state_id uuid,
    p_actor_user_id uuid,
    p_actor_role public.admin_role,
    p_resource_type text,
    p_resource_id uuid
)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare

    v_role public.admin_role;

    v_state_id uuid;

    v_user_id uuid;

begin

    v_user_id := auth.uid();

    v_role := private.current_admin_role();

    v_state_id := private.current_admin_state_id();

    if v_user_id is null
        or v_role is null
    then
        return false;
    end if;

    if v_role = 'STATE_ADMIN' then

        if v_state_id is null
            or not exists (

                select 1
                from public.states s
                where s.id = v_state_id
                and s.is_active = true

            )
        then
            return false;
        end if;

    end if;

    if v_role = 'SUPER_ADMIN' then
        return true;
    end if;

    if p_module = 'AUTHENTICATION' then

        return coalesce(
            p_actor_user_id = v_user_id,
            false
        );

    end if;

    if p_module in (
        'ADMINISTRATORS',
        'PROFILE'
    ) then

        return coalesce(

            p_resource_type = 'administrator'

            and p_resource_id = v_user_id,

            false

        );

    end if;

    if p_module = 'SETTINGS' then
        return false;
    end if;

    if p_module = 'SYSTEM' then

        -- Allow administrators to inspect their
        -- own audit export generation records.

        if p_resource_type = 'audit_export' then

            return coalesce(

                p_actor_user_id = v_user_id

                and (

                    v_role = 'NATIONAL_ADMIN'

                    or (

                        v_role = 'STATE_ADMIN'

                        and p_state_id = v_state_id

                    )

                ),

                false

            );

        end if;

        return coalesce(

            v_role = 'NATIONAL_ADMIN'

            and p_actor_user_id = v_user_id,

            false

        );

    end if;

    if v_role = 'NATIONAL_ADMIN' then
        return true;
    end if;

    if v_role = 'STATE_ADMIN' then

        return coalesce(

            p_module in (
                'PARTICIPANTS',
                'SCHOOLS',
                'BIOMETRICS',
                'VERIFICATION',
                'DOCUMENTS',
                'PHOTOS',
                'IMPORTS',
                'EXPORTS',
                'ID_CARDS'
            )

            and p_state_id = v_state_id,

            false

        );

    end if;

    return false;

end;
$$;


-- =====================================================
-- 4. Database-backed audit export rate limiting
-- =====================================================

create table private.audit_export_rate_limits (

    actor_user_id uuid not null,

    window_start timestamptz not null,

    request_count integer not null
        default 1,

    primary key (
        actor_user_id,
        window_start
    ),

    constraint audit_export_positive_request_count
        check (request_count > 0)

);

create index audit_export_rate_limits_window_idx

on private.audit_export_rate_limits (
    window_start
);

alter table private.audit_export_rate_limits
enable row level security;

revoke all on private.audit_export_rate_limits

from public, anon, authenticated, service_role;


create function private.consume_audit_export_quota(
    p_actor_user_id uuid
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare

    v_window timestamptz;

    v_count integer;

begin

    if p_actor_user_id is null
        or p_actor_user_id is distinct from auth.uid()
        or private.current_admin_role() is null
    then

        raise exception 'Invalid audit export actor'
            using errcode = '42501';

    end if;

    -- Five snapshot requests per UTC minute.

    v_window := date_trunc(
        'minute',
        clock_timestamp()
    );

    insert into private.audit_export_rate_limits (
        actor_user_id,
        window_start,
        request_count
    )
    values (
        p_actor_user_id,
        v_window,
        1
    )

    on conflict (
        actor_user_id,
        window_start
    )

    do update

    set request_count =
        private.audit_export_rate_limits.request_count + 1

    where
        private.audit_export_rate_limits.request_count < 5

    returning request_count
    into v_count;

    if v_count is null then

        raise exception 'Audit export rate limit exceeded'
            using errcode = 'P0001';

    end if;

end;
$$;


-- =====================================================
-- 5. Snapshot-based audit export RPC
-- =====================================================

create function public.get_audit_export_snapshot(

    p_search text default null,

    p_module text default null,

    p_outcome text default null,

    p_severity text default null,

    p_state_id uuid default null,

    p_actor_id uuid default null,

    p_from timestamptz default null,

    p_to timestamptz default null

)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare

    v_role public.admin_role;

    v_state_id uuid;

    v_search text;

    v_result jsonb;

begin

    v_role := private.current_admin_role();

    v_state_id := private.current_admin_state_id();

    if auth.uid() is null
        or v_role is null
    then

        raise exception 'Active administrator required'
            using errcode = '42501';

    end if;

    if v_role = 'STATE_ADMIN' then

        if v_state_id is null
            or not exists (

                select 1
                from public.states s
                where s.id = v_state_id
                and s.is_active = true

            )
        then

            raise exception 'Invalid administrator state'
                using errcode = '42501';

        end if;

        if p_state_id is not null
            and p_state_id is distinct from v_state_id
        then

            raise exception 'Audit state access denied'
                using errcode = '42501';

        end if;

    end if;

    v_search := nullif(
        btrim(p_search),
        ''
    );

    if length(v_search) > 100 then

        raise exception 'Audit search is too long'
            using errcode = '22023';

    end if;

    if p_module is not null
        and not exists (

            select 1

            from unnest(
                enum_range(null::public.audit_module)
            ) as m(value)

            where m.value::text = p_module

        )
    then

        raise exception 'Invalid audit module'
            using errcode = '22023';

    end if;

    if p_outcome is not null
        and p_outcome not in (
            'SUCCESS',
            'FAILURE',
            'DENIED',
            'UNSPECIFIED'
        )
    then

        raise exception 'Invalid audit outcome'
            using errcode = '22023';

    end if;

    if p_severity is not null
        and p_severity not in (
            'INFO',
            'WARNING',
            'CRITICAL'
        )
    then

        raise exception 'Invalid audit severity'
            using errcode = '22023';

    end if;

    if p_from is not null
        and p_to is not null
        and p_from >= p_to
    then

        raise exception 'Invalid audit date range'
            using errcode = '22023';

    end if;

    perform private.consume_audit_export_quota(
        auth.uid()
    );

    -- One SQL statement retrieves the entire
    -- authorized export dataset.
    --
    -- Fetch at most 5001 records so the application
    -- can reject exports exceeding 5000.

    with filtered as materialized (

        select

            a.*,

            s.name as state_name

        from private.unified_visible_audit_history a

        left join public.states s
            on s.id = a.state_id

        where

            (
                p_module is null
                or a.module::text = p_module
            )

            and (

                p_outcome is null

                or (

                    p_outcome = 'UNSPECIFIED'

                    and a.outcome is null

                )

                or a.outcome::text = p_outcome

            )

            and (

                p_severity is null

                or a.severity::text = p_severity

            )

            and (

                p_state_id is null

                or a.state_id = p_state_id

            )

            and (

                p_actor_id is null

                or a.actor_user_id = p_actor_id

            )

            and (

                p_from is null

                or a.occurred_at >= p_from

            )

            and (

                p_to is null

                or a.occurred_at < p_to

            )

            and (

                v_search is null

                or strpos(
                    lower(a.action),
                    lower(v_search)
                ) > 0

                or strpos(
                    lower(replace(a.action, '_', ' ')),
                    lower(v_search)
                ) > 0

                or strpos(
                    coalesce(a.resource_id::text, ''),
                    lower(v_search)
                ) > 0

                or strpos(
                    coalesce(a.actor_user_id::text, ''),
                    lower(v_search)
                ) > 0

                or strpos(
                    a.id::text,
                    lower(v_search)
                ) > 0

                or strpos(
                    lower(coalesce(s.name, '')),
                    lower(v_search)
                ) > 0

            )

        order by

            a.occurred_at desc,

            a.audit_source asc,

            a.id desc

        limit 5001

    )

    select

        case

            when count(*) > 5000 then

                jsonb_build_object(

                    'exceedsLimit', true,

                    'recordCount', count(*),

                    'records', '[]'::jsonb

                )

            else

                jsonb_build_object(

                    'exceedsLimit', false,

                    'recordCount', count(*),

                    'records',

                    coalesce(

                        jsonb_agg(

                            jsonb_build_object(

                                'id', a.id,

                                'eventId', a.event_id,

                                'module', a.module,

                                'action', a.action,

                                'outcome', a.outcome,

                                'severity', a.severity,

                                'actorUserId', a.actor_user_id,

                                'actorRole', a.actor_role,

                                'stateId', a.state_id,

                                'stateName', a.state_name,

                                'resourceType', a.resource_type,

                                'resourceId', a.resource_id,

                                'occurredAt', a.occurred_at,

                                'source', a.audit_source

                            )

                            order by

                                a.occurred_at desc,

                                a.audit_source asc,

                                a.id desc

                        ),

                        '[]'::jsonb

                    )

                )

        end

    into v_result

    from filtered a;

    return v_result;

end;
$$;


-- =====================================================
-- 6. Audit retention policy configuration
-- =====================================================

create table private.audit_retention_policy (

    id smallint primary key
        default 1,

    centralized_retention_days integer,

    administrator_retention_days integer,

    enforcement_enabled boolean not null
        default false,

    approved_at timestamptz,

    approved_by uuid,

    updated_at timestamptz not null
        default clock_timestamp(),

    constraint audit_retention_singleton
        check (id = 1),

    constraint audit_retention_positive_days
        check (

            (
                centralized_retention_days is null

                or centralized_retention_days > 0
            )

            and (

                administrator_retention_days is null

                or administrator_retention_days > 0

            )

        ),

    constraint audit_retention_approval_required
        check (

            not enforcement_enabled

            or (

                centralized_retention_days is not null

                and administrator_retention_days is not null

                and approved_at is not null

                and approved_by is not null

            )

        )

);

insert into private.audit_retention_policy (
    id,
    enforcement_enabled
)
values (
    1,
    false
);

alter table private.audit_retention_policy
enable row level security;

revoke all on private.audit_retention_policy

from public, anon, authenticated, service_role;


-- =====================================================
-- 7. Legal hold records
-- =====================================================

create table private.audit_legal_holds (

    id uuid primary key
        default gen_random_uuid(),

    audit_source text not null,

    audit_record_id uuid not null,

    hold_reference uuid not null,

    placed_by uuid not null,

    placed_at timestamptz not null
        default clock_timestamp(),

    released_by uuid,

    released_at timestamptz,

    constraint audit_legal_hold_valid_source
        check (

            audit_source in (
                'CENTRALIZED',
                'ADMINISTRATOR_ACTIVITY'
            )

        ),

    constraint audit_legal_hold_release_consistency
        check (

            (
                released_by is null
                and released_at is null
            )

            or (

                released_by is not null

                and released_at is not null

                and released_at >= placed_at

            )

        )

);

create unique index audit_legal_hold_active_idx

on private.audit_legal_holds (
    audit_source,
    audit_record_id
)

where released_at is null;

alter table private.audit_legal_holds
enable row level security;

revoke all on private.audit_legal_holds

from public, anon, authenticated, service_role;


-- =====================================================
-- 8. Read-only retention assessment
-- =====================================================

create view private.audit_retention_assessment
as

select

    policy.enforcement_enabled,

    policy.centralized_retention_days,

    policy.administrator_retention_days,

    policy.approved_at,

    (

        select count(*)

        from public.audit_logs a

        where policy.centralized_retention_days
            is not null

        and a.occurred_at <

            now() - make_interval(

                days =>
                    policy.centralized_retention_days

            )

        and not exists (

            select 1

            from private.audit_legal_holds h

            where h.audit_source = 'CENTRALIZED'

            and h.audit_record_id = a.id

            and h.released_at is null

        )

    ) as centralized_retention_candidates,

    (

        select count(*)

        from public.administrator_activity_logs a

        where policy.administrator_retention_days
            is not null

        and a.created_at <

            now() - make_interval(

                days =>
                    policy.administrator_retention_days

            )

        and not exists (

            select 1

            from private.audit_legal_holds h

            where h.audit_source =
                'ADMINISTRATOR_ACTIVITY'

            and h.audit_record_id = a.id

            and h.released_at is null

        )

    ) as administrator_retention_candidates,

    (

        select count(*)

        from private.audit_legal_holds h

        where h.released_at is null

    ) as active_legal_holds

from private.audit_retention_policy policy

where policy.id = 1;


-- =====================================================
-- 9. Restrict private functions and views
-- =====================================================

revoke all on function
private.can_view_normalized_admin_audit(
    uuid,
    public.admin_role,
    public.admin_role
)
from public, anon, authenticated, service_role;

revoke all on function
private.can_view_centralized_audit(
    public.audit_module,
    uuid,
    uuid,
    public.admin_role,
    text,
    uuid
)
from public, anon, authenticated, service_role;

revoke all on function
private.consume_audit_export_quota(uuid)
from public, anon, authenticated, service_role;

revoke all on
private.visible_authentication_audit_history
from public, anon, authenticated, service_role;

revoke all on
private.audit_retention_assessment
from public, anon, authenticated, service_role;


-- =====================================================
-- 10. Restrict snapshot RPC
-- =====================================================

revoke all on function
public.get_audit_export_snapshot(
    text,
    text,
    text,
    text,
    uuid,
    uuid,
    timestamptz,
    timestamptz
)
from public, anon, authenticated, service_role;

grant execute on function
public.get_audit_export_snapshot(
    text,
    text,
    text,
    text,
    uuid,
    uuid,
    timestamptz,
    timestamptz
)
to authenticated;


commit;