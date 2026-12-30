begin;

-- =====================================================
-- NPCMS PHASE 3.13.4
-- SECURE REGISTRATION TREND ANALYTICS
-- =====================================================

create function public.get_dashboard_registration_trends(
    p_edition_id uuid,
    p_state_id uuid default null,
    p_days integer default 30,
    p_granularity text default 'DAILY'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_state_id uuid;
    v_end_date date;
    v_start_date date;
    v_previous_start_date date;

    v_start_at timestamptz;
    v_end_at timestamptz;
    v_previous_start_at timestamptz;

    v_result jsonb;
begin

    -- Resolve authorized geographical scope.

    v_state_id :=
        private.resolve_dashboard_scope(
            p_state_id
        );

    -- Validate requested date range.

    if p_days is null
        or p_days not in (7, 30, 90)
    then
        raise exception 'Invalid registration trend period'
            using errcode = '22023';
    end if;

    if p_granularity is null
        or p_granularity not in (
            'DAILY',
            'WEEKLY'
        )
    then
        raise exception 'Invalid trend granularity'
            using errcode = '22023';
    end if;

    if p_edition_id is null
        or not exists (
            select 1
            from public.championship_editions e
            where e.id = p_edition_id
        )
    then
        raise exception 'Championship edition not found'
            using errcode = '22023';
    end if;

    -- Calculate date boundaries using WAT.

    v_end_date :=
        (now() at time zone 'Africa/Lagos')::date;

    v_start_date :=
        v_end_date - (p_days - 1);

    v_previous_start_date :=
        v_start_date - p_days;

    v_start_at :=
        v_start_date::timestamp
        at time zone 'Africa/Lagos';

    v_end_at :=
        (v_end_date + 1)::timestamp
        at time zone 'Africa/Lagos';

    v_previous_start_at :=
        v_previous_start_date::timestamp
        at time zone 'Africa/Lagos';

    with scoped_registrations as materialized (

        select
            (
                p.created_at
                at time zone 'Africa/Lagos'
            )::date as registration_date

        from public.participants p

        where p.edition_id = p_edition_id

            and p.deleted_at is null

            and (
                v_state_id is null
                or p.state_id = v_state_id
            )

            and p.created_at >=
                v_previous_start_at

            and p.created_at < v_end_at

            and p.created_at <= now()

    ),

    daily_counts as (

        select
            registration_date,
            count(*) as registrations

        from scoped_registrations

        group by registration_date

    ),

    calendar_days as (

        select
            v_start_date + day_number
                as registration_date

        from generate_series(
            0,
            p_days - 1
        ) as days(day_number)

    ),

    complete_daily_series as (

        select
            c.registration_date,

            coalesce(
                d.registrations,
                0
            ) as registrations

        from calendar_days c

        left join daily_counts d

            on d.registration_date =
                c.registration_date

    ),

    bucketed_series as (

        select

            case

                when p_granularity = 'WEEKLY'

                then v_start_date + (
                    (
                        registration_date -
                        v_start_date
                    ) / 7
                ) * 7

                else registration_date

            end as bucket_start,

            sum(registrations)
                as registrations

        from complete_daily_series

        group by 1

    ),

    period_totals as (

        select

            coalesce(
                sum(registrations) filter (
                    where registration_date >=
                        v_start_date
                ),
                0
            ) as current_total,

            coalesce(
                sum(registrations) filter (
                    where registration_date <
                        v_start_date
                ),
                0
            ) as previous_total

        from daily_counts

    ),

    peak_day as (

        select
            registration_date,
            registrations

        from complete_daily_series

        where registrations > 0

        order by
            registrations desc,
            registration_date asc

        limit 1

    )

    select jsonb_build_object(

        'editionId',
            p_edition_id,

        'stateId',
            v_state_id,

        'timezone',
            'Africa/Lagos',

        'days',
            p_days,

        'granularity',
            p_granularity,

        'startDate',
            v_start_date,

        'endDate',
            v_end_date,

        'previousStartDate',
            v_previous_start_date,

        'previousEndDate',
            v_start_date - 1,

        'totalRegistrations',
            t.current_total,

        'previousRegistrations',
            t.previous_total,

        'averageDailyRegistrations',

            round(
                t.current_total::numeric /
                p_days,
                1
            ),

        'growthPercentage',

            case

                when t.previous_total = 0
                    then null

                else round(
                    (
                        (
                            t.current_total -
                            t.previous_total
                        )::numeric /
                        t.previous_total
                    ) * 100,
                    1
                )

            end,

        'peakDay',

            (
                select jsonb_build_object(
                    'date',
                        p.registration_date,

                    'registrations',
                        p.registrations
                )

                from peak_day p
            ),

        'series',

            (
                select coalesce(

                    jsonb_agg(

                        jsonb_build_object(

                            'startDate',
                                b.bucket_start,

                            'endDate',

                                case

                                    when p_granularity =
                                        'WEEKLY'

                                    then least(
                                        b.bucket_start + 6,
                                        v_end_date
                                    )

                                    else b.bucket_start

                                end,

                            'registrations',
                                b.registrations

                        )

                        order by b.bucket_start

                    ),

                    '[]'::jsonb

                )

                from bucketed_series b
            ),

        'generatedAt',
            now()

    )

    into v_result

    from period_totals t;

    return v_result;

end;
$$;


-- =====================================================
-- Restrict execution permissions
-- =====================================================

revoke all on function
public.get_dashboard_registration_trends(
    uuid,
    uuid,
    integer,
    text
)
from public, anon, authenticated, service_role;

grant execute on function
public.get_dashboard_registration_trends(
    uuid,
    uuid,
    integer,
    text
)
to authenticated;


-- =====================================================
-- Supporting analytics indexes
-- =====================================================

create index if not exists
participants_registration_trends_national_idx

on public.participants (
    edition_id,
    created_at
)

where deleted_at is null;


create index if not exists
participants_registration_trends_state_idx

on public.participants (
    edition_id,
    state_id,
    created_at
)

where deleted_at is null;

commit;