-- =========================================================
-- NPCMS: Complete dashboard database integration
-- =========================================================

create or replace function public.get_dashboard_overview(
  p_edition_id uuid,
  p_state_id uuid default null
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $function$

declare
  v_result jsonb;

begin

  -- Require an authenticated user.

  if auth.uid() is null then
    raise exception 'Authentication required.'
      using errcode = '42501';
  end if;

  -- Validate jurisdiction when a state is supplied.

  if p_state_id is not null
    and not private.can_access_state(p_state_id)
  then
    raise exception 'Unauthorized state access.'
      using errcode = '42501';
  end if;

  with

  -- -------------------------------------------------------
  -- Active participants for the selected edition/jurisdiction
  -- -------------------------------------------------------

  scoped_participants as materialized (
    select
      p.id,
      p.registration_id,
      p.surname,
      p.first_name,
      p.other_names,
      p.state_id,
      p.school_id,
      p.verification_status,
      p.biometric_status,
      p.created_at,
      p.verified_at

    from public.participants p

    where p.edition_id = p_edition_id
      and p.deleted_at is null
      and (
        p_state_id is null
        or p.state_id = p_state_id
      )
  ),

  -- -------------------------------------------------------
  -- Active schools for the selected jurisdiction
  -- -------------------------------------------------------

  scoped_schools as materialized (
    select
      s.id,
      s.name,
      s.state_id

    from public.schools s

    where s.deleted_at is null
      and (
        p_state_id is null
        or s.state_id = p_state_id
      )
  ),

  -- -------------------------------------------------------
  -- Participant aggregates by state
  -- -------------------------------------------------------

  state_participant_counts as (
    select
      p.state_id,

      count(*) as participants,

      count(*) filter (
        where p.verification_status = 'VERIFIED'
      ) as verified,

      count(*) filter (
        where p.verification_status in (
          'PENDING',
          'CORRECTION_REQUIRED'
        )
      ) as pending,

      count(*) filter (
        where p.verification_status = 'REJECTED'
      ) as rejected

    from scoped_participants p

    group by p.state_id
  ),

  -- -------------------------------------------------------
  -- School aggregates by state
  -- -------------------------------------------------------

  state_school_counts as (
    select
      s.state_id,
      count(*) as schools

    from scoped_schools s

    group by s.state_id
  ),

  -- -------------------------------------------------------
  -- Participant aggregates by school
  -- -------------------------------------------------------

  school_participant_counts as (
    select
      p.school_id,

      count(*) as participants,

      count(*) filter (
        where p.verification_status = 'VERIFIED'
      ) as verified,

      count(*) filter (
        where p.verification_status in (
          'PENDING',
          'CORRECTION_REQUIRED'
        )
      ) as pending,

      count(*) filter (
        where p.verification_status = 'REJECTED'
      ) as rejected

    from scoped_participants p

    group by p.school_id
  ),

  -- -------------------------------------------------------
  -- State-level registration summaries
  -- -------------------------------------------------------

  state_summaries as (
    select
      st.id,
      st.name,

      coalesce(sc.schools, 0) as schools,

      coalesce(pc.participants, 0) as participants,

      coalesce(pc.verified, 0) as verified,

      coalesce(pc.pending, 0) as pending,

      coalesce(pc.rejected, 0) as rejected

    from public.states st

    left join state_school_counts sc
      on sc.state_id = st.id

    left join state_participant_counts pc
      on pc.state_id = st.id

    where st.is_active = true
      and (
        p_state_id is null
        or st.id = p_state_id
      )
  ),

  -- -------------------------------------------------------
  -- School-level registration summaries
  -- -------------------------------------------------------

  school_summaries as (
    select
      s.id,
      s.name,

      1::bigint as schools,

      coalesce(pc.participants, 0) as participants,

      coalesce(pc.verified, 0) as verified,

      coalesce(pc.pending, 0) as pending,

      coalesce(pc.rejected, 0) as rejected

    from scoped_schools s

    left join school_participant_counts pc
      on pc.school_id = s.id

    where p_state_id is not null
      and s.state_id = p_state_id
  ),

  -- -------------------------------------------------------
  -- Six-month registration trend
  -- -------------------------------------------------------

  month_series as (
    select
      generate_series(
        date_trunc('month', now()) - interval '5 months',
        date_trunc('month', now()),
        interval '1 month'
      ) as month_start
  ),

  registration_counts as (
    select
      m.month_start,
      count(p.id) as registered

    from month_series m

    left join scoped_participants p
      on p.created_at >= m.month_start
      and p.created_at < m.month_start + interval '1 month'

    group by m.month_start
  ),

  verification_counts as (
    select
      m.month_start,

      count(p.id) as verified

    from month_series m

    left join scoped_participants p
      on p.verified_at >= m.month_start
      and p.verified_at < m.month_start + interval '1 month'
      and p.verification_status = 'VERIFIED'

    group by m.month_start
  ),

  -- -------------------------------------------------------
  -- Monthly trend output
  -- -------------------------------------------------------

  monthly_trends as (
    select
      m.month_start,

      to_char(m.month_start, 'Mon') as month,

      coalesce(rc.registered, 0) as registered,

      coalesce(vc.verified, 0) as verified

    from month_series m

    left join registration_counts rc
      on rc.month_start = m.month_start

    left join verification_counts vc
      on vc.month_start = m.month_start
  )

  -- -------------------------------------------------------
  -- Build complete dashboard response
  -- -------------------------------------------------------

  select jsonb_build_object(

    -- National or state statistics.

    'stats', (
      select jsonb_build_object(

        'totalParticipants',
        count(*),

        'totalSchools',
        (
          select count(*)
          from scoped_schools
        ),

        'verifiedParticipants',
        count(*) filter (
          where verification_status = 'VERIFIED'
        ),

        'pendingParticipants',
        count(*) filter (
          where verification_status in (
            'PENDING',
            'CORRECTION_REQUIRED'
          )
        ),

        'rejectedParticipants',
        count(*) filter (
          where verification_status = 'REJECTED'
        )

      )
      from scoped_participants
    ),

    -- Six-month registration trends.

    'trends', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'month', month,
            'registered', registered,
            'verified', verified
          )
          order by month_start
        )
        from monthly_trends
      ),
      '[]'::jsonb
    ),

    -- Biometric statistics.

    'biometrics', (
      select jsonb_build_object(

        'enrolled',
        count(*) filter (
          where biometric_status = 'ENROLLED'
        ),

        'partial',
        count(*) filter (
          where biometric_status = 'PARTIALLY_ENROLLED'
        ),

        'exempted',
        count(*) filter (
          where biometric_status = 'EXEMPTED'
        ),

        'notEnrolled',
        count(*) filter (
          where biometric_status not in (
            'ENROLLED',
            'PARTIALLY_ENROLLED',
            'EXEMPTED'
          )
        )

      )
      from scoped_participants
    ),

    -- National administrators see state summaries.
    -- State administrators see school summaries.

    'registrationSummary',

    case

      when p_state_id is null then

        coalesce(
          (
            select jsonb_agg(
              jsonb_build_object(
                'id', id,
                'name', name,
                'participants', participants,
                'schools', schools,
                'verified', verified,
                'pending', pending,
                'rejected', rejected
              )
              order by participants desc, name
            )
            from state_summaries
          ),
          '[]'::jsonb
        )

      else

        coalesce(
          (
            select jsonb_agg(
              jsonb_build_object(
                'id', id,
                'name', name,
                'participants', participants,
                'schools', schools,
                'verified', verified,
                'pending', pending,
                'rejected', rejected
              )
              order by participants desc, name
            )
            from school_summaries
          ),
          '[]'::jsonb
        )

    end,

    -- Latest five participant registrations.

    'recentParticipants',

    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', recent.id,
            'registrationId', recent.registration_id,

            'fullName',
              concat_ws(
                ' ',
                recent.surname,
                recent.first_name,
                recent.other_names
              ),

            'school', recent.school_name,
            'state', recent.state_name,
            'status', recent.verification_status,
            'registeredAt', recent.created_at
          )
          order by recent.created_at desc
        )

        from (
          select
            p.id,
            p.registration_id,
            p.surname,
            p.first_name,
            p.other_names,
            p.verification_status,
            p.created_at,
            s.name as school_name,
            st.name as state_name

          from scoped_participants p

          left join public.schools s
            on s.id = p.school_id

          left join public.states st
            on st.id = p.state_id

          order by p.created_at desc, p.id desc

          limit 5

        ) recent
      ),
      '[]'::jsonb
    ),

    -- Audit activities will be connected separately.

    'recentActivities',
    '[]'::jsonb

  )

  into v_result;

  return v_result;

end;

$function$;


-- Restrict RPC access.

revoke all on function
  public.get_dashboard_overview(uuid, uuid)
from public, anon, authenticated;

grant execute on function
  public.get_dashboard_overview(uuid, uuid)
to authenticated;


-- Support verification trend lookups.

create index if not exists
  participants_active_edition_verified_at_idx

on public.participants (
  edition_id,
  verified_at desc
)

where deleted_at is null
  and verified_at is not null;