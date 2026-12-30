begin;

-- =====================================================
-- NPCMS PHASE 3.13.5
-- SECURE PARTICIPANT COMPLIANCE ANALYTICS
-- =====================================================

create function public.get_dashboard_compliance_analytics(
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

    -- Enforce active administrator and state authorization.

    v_state_id :=
        private.resolve_dashboard_scope(
            p_state_id
        );

    -- Validate championship edition.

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

    with scoped_participants as materialized (

        select
            p.id,
            p.verification_status::text
                as verification_status

        from public.participants p

        where p.edition_id = p_edition_id

            and p.deleted_at is null

            and (
                v_state_id is null
                or p.state_id = v_state_id
            )

    ),

    participant_readiness as materialized (

        select
            p.id,

            p.verification_status,

            private.evaluate_participant_readiness(
                p.id
            ) as readiness

        from scoped_participants p

    ),

    compliance_flags as materialized (

        select

            verification_status,

            coalesce(
                (
                    readiness ->> 'ready'
                )::boolean,
                false
            ) as is_ready,

            coalesce(
                (
                    readiness #>>
                    '{checks,passportPhoto}'
                )::boolean,
                false
            ) as passport_compliant,

            coalesce(
                (
                    readiness #>>
                    '{checks,signedRegistrationForm}'
                )::boolean,
                false
            ) as form_compliant,

            coalesce(
                (
                    readiness #>>
                    '{checks,biometrics}'
                )::boolean,
                false
            ) as biometric_compliant,

            coalesce(
                (
                    readiness #>>
                    '{checks,ageEligible}'
                )::boolean,
                false
            ) as age_eligible,

            coalesce(
                (
                    readiness #>>
                    '{checks,schoolEligible}'
                )::boolean,
                false
            ) as school_eligible,

            coalesce(
                (
                    readiness #>>
                    '{checks,sportsRegistration}'
                )::boolean,
                false
            ) as sports_compliant,

            readiness ->> 'biometricBasis'
                as biometric_basis

        from participant_readiness

    ),

    totals as (

        select

            count(*) as total_participants,

            count(*) filter (
                where verification_status =
                    'VERIFIED'
            ) as verified,

            count(*) filter (
                where verification_status <>
                    'VERIFIED'
            ) as not_verified,

            count(*) filter (
                where is_ready
            ) as ready,

            count(*) filter (
                where not is_ready
            ) as not_ready,

            count(*) filter (
                where is_ready
                    and verification_status <>
                        'VERIFIED'
            ) as ready_for_review,

            count(*) filter (
                where verification_status =
                    'VERIFIED'
                    and not is_ready
            ) as verified_with_gaps,

            count(*) filter (
                where passport_compliant
            ) as passport_compliant,

            count(*) filter (
                where form_compliant
            ) as form_compliant,

            count(*) filter (
                where passport_compliant
                    and form_compliant
            ) as documents_compliant,

            count(*) filter (
                where biometric_compliant
            ) as biometric_compliant,

            count(*) filter (
                where biometric_compliant

                    and biometric_basis =
                        'HARDWARE'
            ) as hardware_enrolled,

            count(*) filter (
                where biometric_compliant

                    and biometric_basis =
                        'APPROVED_EXEMPTION'
            ) as approved_exemptions,

            count(*) filter (
                where age_eligible
            ) as age_eligible,

            count(*) filter (
                where school_eligible
            ) as school_eligible,

            count(*) filter (
                where sports_compliant
            ) as sports_compliant

        from compliance_flags

    ),

    verification_distribution as (

        select

            verification_status as status,

            count(*) as count

        from compliance_flags

        group by verification_status

    )

    select jsonb_build_object(

        'editionId',
            p_edition_id,

        'stateId',
            v_state_id,

        'totalParticipants',
            t.total_participants,

        'verification',

            jsonb_build_object(

                'verified',
                    t.verified,

                'notVerified',
                    t.not_verified,

                'distribution',

                    (
                        select coalesce(

                            jsonb_agg(

                                jsonb_build_object(
                                    'status', d.status,
                                    'count', d.count
                                )

                                order by d.status

                            ),

                            '[]'::jsonb

                        )

                        from verification_distribution d
                    )

            ),

        'biometrics',

            jsonb_build_object(

                'compliant',
                    t.biometric_compliant,

                'hardwareEnrolled',
                    t.hardware_enrolled,

                'approvedExemptions',
                    t.approved_exemptions,

                'otherCompliant',

                    t.biometric_compliant
                    - t.hardware_enrolled
                    - t.approved_exemptions,

                'outstanding',

                    t.total_participants
                    - t.biometric_compliant

            ),

        'documents',

            jsonb_build_object(

                'passportCompliant',
                    t.passport_compliant,

                'passportOutstanding',

                    t.total_participants
                    - t.passport_compliant,

                'formCompliant',
                    t.form_compliant,

                'formOutstanding',

                    t.total_participants
                    - t.form_compliant,

                'fullyCompliant',
                    t.documents_compliant,

                'outstanding',

                    t.total_participants
                    - t.documents_compliant

            ),

        'readiness',

            jsonb_build_object(

                'ready',
                    t.ready,

                'notReady',
                    t.not_ready,

                'readyForReview',
                    t.ready_for_review,

                'verifiedWithGaps',
                    t.verified_with_gaps,

                'ageEligible',
                    t.age_eligible,

                'schoolEligible',
                    t.school_eligible,

                'sportsCompliant',
                    t.sports_compliant

            ),

        'generatedAt',
            now()

    )

    into v_result

    from totals t;

    return v_result;

end;
$$;


-- =====================================================
-- FUNCTION PERMISSIONS
-- =====================================================

revoke all on function
public.get_dashboard_compliance_analytics(
    uuid,
    uuid
)
from public, anon, authenticated, service_role;

grant execute on function
public.get_dashboard_compliance_analytics(
    uuid,
    uuid
)
to authenticated;

commit;