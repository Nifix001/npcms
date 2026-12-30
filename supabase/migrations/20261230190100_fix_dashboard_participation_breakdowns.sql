begin;

-- =====================================================
-- NPCMS PHASE 3.13.6
-- STATE, SCHOOL AND SPORT PARTICIPATION ANALYTICS
-- =====================================================

create or replace function public.get_dashboard_participation_breakdowns(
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
    v_result jsonb;
begin

    v_state_id :=
        private.resolve_dashboard_scope(
            p_state_id
        );

    if p_edition_id is null
        or not exists (
            select 1
            from public.championship_editions
            where id = p_edition_id
        )
    then
        raise exception 'Championship edition not found'
            using errcode = '22023';
    end if;

    with scoped_participants as materialized (

        select
            p.id,
            p.state_id,
            p.school_id,
            p.verification_status

        from public.participants p

        where p.edition_id = p_edition_id

            and p.deleted_at is null

            and (
                v_state_id is null
                or p.state_id = v_state_id
            )

    ),

    scoped_states as (

        select
            s.id,
            s.name,
            s.code,
            s.is_active

        from public.states s

        where v_state_id is null
            or s.id = v_state_id

    ),

    state_participant_counts as (

        select
            p.state_id,

            count(*) as participants,

            count(*) filter (
                where p.verification_status = 'VERIFIED'
            ) as verified,

            count(distinct p.school_id)
                as participating_schools

        from scoped_participants p

        group by p.state_id

    ),

    state_school_counts as (

        select
            s.state_id,

            count(*) as active_schools

        from public.schools s

        where s.deleted_at is null

            and (
                v_state_id is null
                or s.state_id = v_state_id
            )

        group by s.state_id

    ),

    state_breakdown as (

        select
            s.id,
            s.name,
            s.code,
            s.is_active,

            coalesce(
                p.participants, 0
            ) as participants,

            coalesce(
                p.verified, 0
            ) as verified,

            coalesce(
                p.participating_schools, 0
            ) as participating_schools,

            coalesce(
                sc.active_schools, 0
            ) as active_schools

        from scoped_states s

        left join state_participant_counts p
            on p.state_id = s.id

        left join state_school_counts sc
            on sc.state_id = s.id

    ),

    school_participant_counts as (

        select
            p.school_id,
            p.state_id,

            count(*) as participants,

            count(*) filter (
                where p.verification_status = 'VERIFIED'
            ) as verified

        from scoped_participants p

        group by
            p.school_id,
            p.state_id

    ),

    school_breakdown as (

        select
            s.id,
            s.name,
            s.school_code,
            s.state_id,
            st.name as state_name,

            (
                s.deleted_at is not null
            ) as is_archived,

            p.participants,
            p.verified

        from school_participant_counts p

        join public.schools s
            on s.id = p.school_id
            and s.state_id = p.state_id

        join public.states st
            on st.id = s.state_id

    ),

    ranked_schools as (

        select *

        from school_breakdown

        order by
            participants desc,
            name asc,
            id asc

        limit 50

    ),

    scoped_sport_entries as materialized (

        select
            e.sport_id,
            e.participant_id,
            p.verification_status

        from public.participant_sport_entries e

        join scoped_participants p
            on p.id = e.participant_id
            and p.state_id = e.state_id

        where e.edition_id = p_edition_id

    ),

    sport_counts as (

        select
            e.sport_id,

            count(*) as entries,

            count(distinct e.participant_id)
                as participants,

            count(distinct e.participant_id)
                filter (
                    where e.verification_status = 'VERIFIED'
                ) as verified

        from scoped_sport_entries e

        group by e.sport_id

    ),

    sport_breakdown as (

        select
            s.id,
            s.name,

            c.entries,
            c.participants,
            c.verified

        from sport_counts c

        join public.sports s
            on s.id = c.sport_id

    )

    select jsonb_build_object(

        'editionId',
            p_edition_id,

        'stateId',
            v_state_id,

        'summary',

            jsonb_build_object(

                'totalParticipants',

                    (
                        select count(*)
                        from scoped_participants
                    ),

                'totalStates',

                    (
                        select count(*)
                        from state_breakdown
                    ),

                'participatingStates',

                    (
                        select count(*)
                        from state_breakdown
                        where participants > 0
                    ),

                'statesWithoutParticipants',

                    (
                        select count(*)
                        from state_breakdown
                        where participants = 0
                    ),

                'activeSchools',

                    (
                        select coalesce(
                            sum(active_schools), 0
                        )
                        from state_breakdown
                    ),

                'participatingSchools',

                    (
                        select count(*)
                        from school_breakdown
                    ),

                'sportsRepresented',

                    (
                        select count(*)
                        from sport_breakdown
                    ),

                'sportEntries',

                    (
                        select count(*)
                        from scoped_sport_entries
                    ),

                'participantsWithSports',

                    (
                        select count(
                            distinct participant_id
                        )
                        from scoped_sport_entries
                    )

            ),

        'states',

            (
                select coalesce(

                    jsonb_agg(

                        jsonb_build_object(

                            'id', s.id,

                            'name', s.name,

                            'code', s.code,

                            'isActive', s.is_active,

                            'participants', s.participants,

                            'verified', s.verified,

                            'activeSchools', s.active_schools,

                            'participatingSchools',
                                s.participating_schools

                        )

                        order by
                            s.participants desc,
                            s.name asc,
                            s.id asc

                    ),

                    '[]'::jsonb

                )

                from state_breakdown s
            ),

        'schools',

            (
                select coalesce(

                    jsonb_agg(

                        jsonb_build_object(

                            'id', s.id,

                            'name', s.name,

                            'code', s.school_code,

                            'stateId', s.state_id,

                            'stateName', s.state_name,

                            'isArchived', s.is_archived,

                            'participants', s.participants,

                            'verified', s.verified

                        )

                        order by
                            s.participants desc,
                            s.name asc,
                            s.id asc

                    ),

                    '[]'::jsonb

                )

                from ranked_schools s
            ),

        'sports',

            (
                select coalesce(

                    jsonb_agg(

                        jsonb_build_object(

                            'id', s.id,

                            'name', s.name,

                            'entries', s.entries,

                            'participants', s.participants,

                            'verified', s.verified

                        )

                        order by
                            s.participants desc,
                            s.name asc,
                            s.id asc

                    ),

                    '[]'::jsonb

                )

                from sport_breakdown s
            ),

        'generatedAt',
            now()

    )

    into v_result;

    return v_result;

end;
$$;


-- =====================================================
-- FUNCTION SECURITY
-- =====================================================

revoke all on function
public.get_dashboard_participation_breakdowns(
    uuid,
    uuid
)
from public, anon, authenticated, service_role;

grant execute on function
public.get_dashboard_participation_breakdowns(
    uuid,
    uuid
)
to authenticated;


-- =====================================================
-- SUPPORTING INDEX
-- =====================================================

create index if not exists
participant_sport_entries_dashboard_scope_idx

on public.participant_sport_entries (
    edition_id,
    state_id,
    participant_id,
    sport_id
);

commit;
