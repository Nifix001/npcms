begin;

-- =====================================================
-- NPCMS PHASE 3.13.1
-- SECURE DASHBOARD ANALYTICS
-- =====================================================


-- =====================================================
-- 1. Resolve authorized dashboard scope
-- =====================================================

create function private.resolve_dashboard_scope(
    p_state_id uuid default null
)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_role text;
    v_assigned_state uuid;
begin
    if auth.uid() is null
        or not private.is_active_admin()
    then
        raise exception 'Dashboard access denied'
            using errcode = '42501';
    end if;

    v_role :=
        private.current_admin_role()::text;

    v_assigned_state :=
        private.current_admin_state_id();

    if v_role = 'STATE_ADMIN' then

        if v_assigned_state is null then
            raise exception 'Administrator state assignment missing'
                using errcode = '42501';
        end if;

        if p_state_id is not null
            and p_state_id <> v_assigned_state
        then
            raise exception 'Cross-state dashboard access denied'
                using errcode = '42501';
        end if;

        return v_assigned_state;

    elsif v_role in (
        'SUPER_ADMIN',
        'NATIONAL_ADMIN'
    ) then

        if p_state_id is not null
            and not exists (
                select 1
                from public.states s
                where s.id = p_state_id
            )
        then
            raise exception 'Invalid dashboard state'
                using errcode = '22023';
        end if;

        return p_state_id;

    else

        raise exception 'Dashboard role not authorized'
            using errcode = '42501';

    end if;
end;
$$;


revoke all on function
private.resolve_dashboard_scope(uuid)
from public, anon, authenticated, service_role;


-- =====================================================
-- 2. Secure dashboard analytics
-- =====================================================

create function public.get_dashboard_analytics(
    p_edition_id uuid default null,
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

    v_edition_id uuid;

    v_edition_name text;

    v_edition_year integer;

    v_edition_status text;

    v_state_name text;

    v_result jsonb;
begin

    -- Resolve authorization before accessing data.

    v_state_id :=
        private.resolve_dashboard_scope(
            p_state_id
        );


    -- Resolve selected or current championship edition.

    if p_edition_id is null then

        select
            e.id,
            e.name,
            e.year,
            e.status::text

        into
            v_edition_id,
            v_edition_name,
            v_edition_year,
            v_edition_status

        from public.championship_editions e

        where e.is_current = true;

    else

        select
            e.id,
            e.name,
            e.year,
            e.status::text

        into
            v_edition_id,
            v_edition_name,
            v_edition_year,
            v_edition_status

        from public.championship_editions e

        where e.id = p_edition_id;

    end if;


    if v_edition_id is null then
        raise exception 'Championship edition not found'
            using errcode = '22023';
    end if;


    if v_state_id is not null then

        select s.name

        into v_state_name

        from public.states s

        where s.id = v_state_id;

    end if;


    -- =================================================
    -- Aggregate scoped operational records
    -- =================================================

    with scoped_participants as materialized (

        select
            p.id,
            p.school_id,
            p.state_id,
            p.edition_id,
            p.verification_status,
            p.biometric_status

        from public.participants p

        where p.edition_id = v_edition_id

            and p.deleted_at is null

            and (
                v_state_id is null

                or p.state_id = v_state_id
            )

    ),

    scoped_schools as materialized (

        select
            s.id,
            s.state_id

        from public.schools s

        where s.deleted_at is null

            and (
                v_state_id is null

                or s.state_id = v_state_id
            )

    ),

    participant_readiness as materialized (

        select
            p.id,

            private.evaluate_participant_readiness(
                p.id
            ) as readiness

        from scoped_participants p

    ),

    participant_totals as (

        select
            count(*) as total,

            count(*) filter (
                where verification_status =
                    'VERIFIED'
            ) as verified,

            count(*) filter (
                where verification_status =
                    'PENDING'
            ) as pending,

            count(*) filter (
                where verification_status =
                    'CORRECTION_REQUIRED'
            ) as correction_required,

            count(*) filter (
                where verification_status =
                    'REJECTED'
            ) as rejected,

            count(distinct school_id)
                as participating_schools,

            count(distinct state_id)
                as participating_states

        from scoped_participants

    ),

    biometric_totals as (

        select
            count(*) filter (
                where p.biometric_status =
                    'ENROLLED'
            ) as enrolled,

            count(*) filter (
                where p.biometric_status =
                    'PARTIALLY_ENROLLED'
            ) as partial,

            count(*) filter (
                where p.biometric_status =
                    'EXEMPTED'
            ) as exempted,

            count(*) filter (
                where p.biometric_status not in (
                    'ENROLLED',
                    'PARTIALLY_ENROLLED',
                    'EXEMPTED'
                )
            ) as not_enrolled

        from scoped_participants p

    ),

    readiness_totals as (

        select
            count(*) filter (
                where readiness ->> 'biometricBasis'
                    = 'HARDWARE'

                    and readiness #>>
                        '{checks,biometrics}'
                        = 'true'
            ) as hardware_compliant,

            count(*) filter (
                where readiness ->> 'biometricBasis'
                    = 'APPROVED_EXEMPTION'

                    and readiness #>>
                        '{checks,biometrics}'
                        = 'true'
            ) as exemption_compliant,

            count(*) filter (
                where readiness #>>
                    '{checks,biometrics}'
                    = 'true'
            ) as biometric_compliant,

            count(*) filter (
                where readiness #>>
                    '{checks,passportPhoto}'
                    = 'true'
            ) as passport_compliant,

            count(*) filter (
                where readiness #>>
                    '{checks,signedRegistrationForm}'
                    = 'true'
            ) as form_compliant,

            count(*) filter (
                where readiness #>>
                    '{checks,passportPhoto}'
                    = 'true'

                    and readiness #>>
                        '{checks,signedRegistrationForm}'
                        = 'true'
            ) as document_compliant,

            count(*) filter (
                where readiness ->> 'ready'
                    = 'true'
            ) as verification_ready

        from participant_readiness

    ),

    card_totals as (

        select

            count(*) filter (
                where c.status = 'ACTIVE'

                    and c.expires_at > now()

                    and p.verification_status =
                        'VERIFIED'
            ) as active_cards,

            count(distinct c.participant_id) filter (
                where c.status = 'ACTIVE'

                    and c.expires_at > now()

                    and p.verification_status =
                        'VERIFIED'
            ) as participants_with_cards

        from public.participant_id_cards c

        inner join scoped_participants p

            on p.id = c.participant_id

            and p.state_id = c.state_id

            and p.edition_id = c.edition_id

    )

    select jsonb_build_object(

        'edition',

        jsonb_build_object(
            'id', v_edition_id,
            'name', v_edition_name,
            'year', v_edition_year,
            'status', v_edition_status
        ),

        'scope',

        jsonb_build_object(
            'type',

            case
                when v_state_id is null
                    then 'NATIONAL'
                else 'STATE'
            end,

            'stateId', v_state_id,

            'stateName', v_state_name
        ),

        'participants',

        jsonb_build_object(
            'total', pt.total,

            'verified', pt.verified,

            'pending', pt.pending,

            'correctionRequired',
                pt.correction_required,

            'rejected', pt.rejected,

            'awaitingVerification',
                pt.pending
                + pt.correction_required,

            'verificationReady',
                rt.verification_ready
        ),

        'schools',

        jsonb_build_object(
            'totalActive',
                (
                    select count(*)
                    from scoped_schools
                ),

            'participating',
                pt.participating_schools
        ),

        'states',

        jsonb_build_object(
            'participating',
                pt.participating_states,

            'totalActive',
                (
                    select count(*)
                    from public.states s

                    where s.is_active = true

                        and (
                            v_state_id is null

                            or s.id = v_state_id
                        )
                )
        ),

        'biometrics',

        jsonb_build_object(
            'enrolled', bt.enrolled,

            'partial', bt.partial,

            'exempted', bt.exempted,

            'notEnrolled', bt.not_enrolled,

            'hardwareCompliant',
                rt.hardware_compliant,

            'exemptionCompliant',
                rt.exemption_compliant,

            'compliant',
                rt.biometric_compliant,

            'nonCompliant',
                pt.total
                - rt.biometric_compliant
        ),

        'documents',

        jsonb_build_object(
            'passportCompliant',
                rt.passport_compliant,

            'passportMissing',
                pt.total
                - rt.passport_compliant,

            'formCompliant',
                rt.form_compliant,

            'formMissing',
                pt.total
                - rt.form_compliant,

            'fullyCompliant',
                rt.document_compliant,

            'incomplete',
                pt.total
                - rt.document_compliant
        ),

        'idCards',

        jsonb_build_object(
            'active',
                ct.active_cards,

            'participantsWithCards',
                ct.participants_with_cards,

            'verifiedWithoutCards',
                pt.verified
                - ct.participants_with_cards
        ),

        'generatedAt',

        now()

    )

    into v_result

    from participant_totals pt

    cross join biometric_totals bt

    cross join readiness_totals rt

    cross join card_totals ct;


    return v_result;

end;
$$;


-- =====================================================
-- 3. Restrict analytics execution
-- =====================================================

revoke all on function
public.get_dashboard_analytics(uuid, uuid)
from public, anon, authenticated, service_role;

grant execute on function
public.get_dashboard_analytics(uuid, uuid)
to authenticated;


-- =====================================================
-- 4. Analytics supporting indexes
-- =====================================================

create index if not exists
participants_dashboard_edition_state_idx

on public.participants (
    edition_id,
    state_id
)

where deleted_at is null;


create index if not exists
participant_id_cards_dashboard_active_idx

on public.participant_id_cards (
    edition_id,
    state_id,
    participant_id,
    expires_at
)

where status = 'ACTIVE';


create index if not exists
schools_dashboard_active_state_idx

on public.schools (
    state_id
)

where deleted_at is null;


commit;