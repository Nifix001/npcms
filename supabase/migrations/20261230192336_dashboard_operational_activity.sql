begin;

-- =====================================================
-- NPCMS PHASE 3.13.7
-- DASHBOARD ACTIVITY AND OPERATIONAL ALERTS
-- =====================================================

create or replace function public.get_dashboard_operational_activity(
    p_edition_id uuid,
    p_state_id uuid default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare

    v_state_id uuid;

    v_edition public.championship_editions%rowtype;

    v_result jsonb;

    v_today date :=
        (now() at time zone 'Africa/Lagos')::date;

begin

    -- Enforce the existing dashboard authorization rules.

    v_state_id :=
        private.resolve_dashboard_scope(
            p_state_id
        );

    select *
    into v_edition

    from public.championship_editions

    where id = p_edition_id;

    if not found then

        raise exception 'Championship edition not found'
            using errcode = '22023';

    end if;

    with visible_activity as materialized (

        select

            a.id,

            a.module,

            a.action,

            a.outcome,

            a.severity,

            a.state_id,

            a.occurred_at,

            s.name as state_name

        from public.audit_logs a

        left join public.states s
            on s.id = a.state_id

        where

            a.module::text in (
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

            and (
                v_state_id is null
                or a.state_id = v_state_id
            )

            and a.occurred_at >=
                now() - interval '7 days'

            and a.occurred_at <= now()

    ),

    recent_activity as (

        select *

        from visible_activity

        order by
            occurred_at desc,
            id desc

        limit 15

    )

    select jsonb_build_object(

        'editionId',
            p_edition_id,

        'stateId',
            v_state_id,

        'activityScope',
            'ALL_EDITIONS',

        'activityWindowDays',
            7,

        'registration',

            jsonb_build_object(

                'status',
                    v_edition.status,

                'enabled',
                    v_edition.registration_enabled,

                'daysUntilClosing',

                    case

                        when v_edition.registration_closes_at
                            is null
                        then null

                        else

                            (
                                v_edition.registration_closes_at
                                at time zone 'Africa/Lagos'
                            )::date - v_today

                    end,

                'closesAt',
                    v_edition.registration_closes_at,

                'deadlinePassed',

                    coalesce(
                        v_edition.registration_closes_at
                            <= now(),

                        false
                    )

            ),

        'operations',

            jsonb_build_object(

                'failedLast24Hours',

                    (
                        select count(*)

                        from visible_activity

                        where outcome::text = 'FAILURE'

                            and occurred_at >=
                                now() - interval '24 hours'
                    ),

                'criticalLast24Hours',

                    (
                        select count(*)

                        from visible_activity

                        where severity::text = 'CRITICAL'

                            and occurred_at >=
                                now() - interval '24 hours'
                    )

            ),

        'activities',

            (
                select coalesce(

                    jsonb_agg(

                        jsonb_build_object(

                            'id',
                                a.id,

                            'module',
                                a.module,

                            'action',
                                a.action,

                            'outcome',
                                a.outcome,

                            'severity',
                                a.severity,

                            'stateId',
                                a.state_id,

                            'stateName',
                                a.state_name,

                            'occurredAt',
                                a.occurred_at

                        )

                        order by
                            a.occurred_at desc,
                            a.id desc

                    ),

                    '[]'::jsonb

                )

                from recent_activity a
            ),

        'generatedAt',
            now()

    )

    into v_result;

    return v_result;

end;
$$;


-- =====================================================
-- RPC SECURITY
-- =====================================================

revoke all on function
public.get_dashboard_operational_activity(
    uuid,
    uuid
)
from public, anon, authenticated, service_role;

grant execute on function
public.get_dashboard_operational_activity(
    uuid,
    uuid
)
to authenticated;


-- =====================================================
-- SUPPORTING INDEXES
-- =====================================================

create index if not exists
audit_logs_dashboard_recent_activity_idx

on public.audit_logs (
    occurred_at desc,
    id desc
);


create index if not exists
audit_logs_dashboard_state_activity_idx

on public.audit_logs (
    state_id,
    occurred_at desc,
    id desc
)

where state_id is not null;

commit;