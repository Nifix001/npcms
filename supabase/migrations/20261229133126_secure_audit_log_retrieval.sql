begin;

-- =====================================================
-- NPCMS PHASE 3.11.7
-- SECURE AUDIT LOG RETRIEVAL
-- =====================================================


-- =====================================================
-- 1. Centralized audit visibility
-- =====================================================

create function private.can_view_centralized_audit(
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

    if v_user_id is null or v_role is null then
        return false;
    end if;

    if v_role = 'SUPER_ADMIN' then
        return true;
    end if;

    -- Confidential authentication records.
    if p_module = 'AUTHENTICATION' then
        return coalesce(
            p_actor_user_id = v_user_id,
            false
        );
    end if;

    -- Centralized administrator records do not
    -- preserve historical target role information.
    -- Restrict these records to the target account.
    --
    -- Administrator activity history is handled
    -- separately by its dedicated visibility rules.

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

    -- Settings remain restricted to super admins.
    if p_module = 'SETTINGS' then
        return false;
    end if;

    -- System activity is private unless it
    -- belongs to the current national administrator.
    if p_module = 'SYSTEM' then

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

            and v_state_id is not null

            and p_state_id = v_state_id,

            false
        );

    end if;

    return false;

end;
$$;


-- =====================================================
-- 2. Unified private audit history
-- =====================================================

create view private.unified_visible_audit_history
as

-- Centralized audit records.

select

    a.id,

    a.event_id,

    a.module,

    a.action,

    a.outcome,

    a.severity,

    a.actor_user_id,

    a.actor_role,

    a.state_id,

    a.resource_type,

    a.resource_id,

    a.occurred_at,

    'CENTRALIZED'::text as audit_source

from public.audit_logs a

where private.can_view_centralized_audit(
    a.module,
    a.state_id,
    a.actor_user_id,
    a.actor_role,
    a.resource_type,
    a.resource_id
)

union all

-- Historical administrator activity.

select

    a.id,

    a.event_id,

    a.module,

    a.action,

    a.outcome,

    a.severity,

    a.actor_user_id,

    a.actor_role,

    a.state_id,

    a.resource_type,

    a.resource_id,

    a.occurred_at,

    a.audit_source

from private.visible_administrator_audit_history a

union all

-- Native authentication activity.
--
-- Do not fabricate historical roles, resource
-- identifiers or authentication outcomes.

select

    a.id,

    a.id as event_id,

    'AUTHENTICATION'::public.audit_module,

    a.action,

    null::public.audit_outcome,

    'INFO'::public.audit_severity,

    a.actor_user_id,

    null::public.admin_role,

    null::uuid,

    'authentication_event'::text,

    null::uuid,

    a.occurred_at,

    a.audit_source

from private.visible_authentication_audit_history a

where a.occurred_at is not null;


-- =====================================================
-- 3. Secure paginated retrieval RPC
-- =====================================================

create function public.get_audit_logs(

    p_search text default null,

    p_module text default null,

    p_outcome text default null,

    p_severity text default null,

    p_state_id uuid default null,

    p_actor_id uuid default null,

    p_from timestamptz default null,

    p_to timestamptz default null,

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

    v_role public.admin_role;

    v_state_id uuid;

    v_search text;

    v_result jsonb;

    v_offset integer;

begin

    -- Authentication and active membership.

    if auth.uid() is null then

        raise exception 'Authentication required'
            using errcode = '42501';

    end if;

    v_role := private.current_admin_role();

    v_state_id := private.current_admin_state_id();

    if v_role is null then

        raise exception 'Active administrator required'
            using errcode = '42501';

    end if;


    -- Validate pagination.

    if p_page is null
        or p_page < 1
        or p_page > 10000
        or p_page_size is null
        or p_page_size < 1
        or p_page_size > 100
    then

        raise exception 'Invalid audit pagination'
            using errcode = '22023';

    end if;

    v_offset := (p_page - 1) * p_page_size;


    -- Validate search.

    v_search := nullif(
        btrim(p_search),
        ''
    );

    if length(v_search) > 100 then

        raise exception 'Audit search is too long'
            using errcode = '22023';

    end if;


    -- Validate enum filters.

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


    -- Validate date boundaries.
    -- p_to is an exclusive upper boundary.

    if p_from is not null
        and p_to is not null
        and p_from >= p_to
    then

        raise exception 'Invalid audit date range'
            using errcode = '22023';

    end if;


    -- Enforce state scope.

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


    -- Authorization is applied by the private view
    -- before filters, totals and pagination.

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
                    lower(
                        replace(a.action, '_', ' ')
                    ),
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

    ),

    summary as (

        select

            count(*) as total,

            count(*) filter (
                where outcome = 'SUCCESS'
            ) as successful,

            count(*) filter (
                where outcome = 'FAILURE'
            ) as failed,

            count(*) filter (
                where outcome = 'DENIED'
            ) as denied,

            count(*) filter (
                where outcome is null
            ) as unspecified,

            count(*) filter (
                where severity = 'CRITICAL'
            ) as critical

        from filtered

    ),

    page_records as (

        select *

        from filtered

        order by
            occurred_at desc,
            audit_source asc,
            id desc

        limit p_page_size

        offset v_offset

    )

    select jsonb_build_object(

        'records',

        coalesce(

            (
                select jsonb_agg(

                    jsonb_build_object(

                        'id', r.id,

                        'eventId', r.event_id,

                        'module', r.module,

                        'action', r.action,

                        'outcome', r.outcome,

                        'severity', r.severity,

                        'actorUserId', r.actor_user_id,

                        'actorRole', r.actor_role,

                        'stateId', r.state_id,

                        'stateName', r.state_name,

                        'resourceType', r.resource_type,

                        'resourceId', r.resource_id,

                        'occurredAt', r.occurred_at,

                        'source', r.audit_source

                    )

                    order by
                        r.occurred_at desc,
                        r.audit_source asc,
                        r.id desc

                )

                from page_records r
            ),

            '[]'::jsonb

        ),

        'summary',

        (
            select to_jsonb(summary)
            from summary
        ),

        'pagination',

        jsonb_build_object(

            'page', p_page,

            'pageSize', p_page_size,

            'total', summary.total,

            'totalPages',

            greatest(
                1,
                ceil(
                    summary.total::numeric
                    / p_page_size
                )::integer
            )

        ),

        'states',

        coalesce(

            (
                select jsonb_agg(

                    jsonb_build_object(
                        'id', s.id,
                        'name', s.name
                    )

                    order by s.name

                )

                from public.states s

                where

                    v_role in (
                        'SUPER_ADMIN',
                        'NATIONAL_ADMIN'
                    )

                    or s.id = v_state_id

            ),

            '[]'::jsonb

        )

    )

    into v_result

    from summary;

    return v_result;

end;
$$;


-- =====================================================
-- 4. Restrict private database objects
-- =====================================================

revoke all on private.unified_visible_audit_history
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


-- =====================================================
-- 5. Restrict public RPC execution
-- =====================================================

revoke all on function public.get_audit_logs(
    text,
    text,
    text,
    text,
    uuid,
    uuid,
    timestamptz,
    timestamptz,
    integer,
    integer
)
from public, anon, authenticated, service_role;

grant execute on function public.get_audit_logs(
    text,
    text,
    text,
    text,
    uuid,
    uuid,
    timestamptz,
    timestamptz,
    integer,
    integer
)
to authenticated;


commit;