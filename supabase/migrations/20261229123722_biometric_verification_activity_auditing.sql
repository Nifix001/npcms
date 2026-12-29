begin;

-- =====================================================
-- NPCMS PHASE 3.11.4
-- BIOMETRIC AND VERIFICATION ACTIVITY AUDITING
-- =====================================================
-- =====================================================
-- 0. Register additional biometric and verification
--    audit event definitions
-- =====================================================

insert into private.audit_event_definitions (
    action,
    module,
    resource_type,
    requires_state,
    requires_resource,
    allow_system_actor,
    allowed_outcomes,
    minimum_severity,
    is_active
)
values
(
    'BIOMETRIC_REENROLLED',
    'BIOMETRICS',
    'participant',
    true,
    true,
    false,
    '{SUCCESS}',
    'INFO',
    true
),
(
    'PARTICIPANT_VERIFICATION_INVALIDATED',
    'VERIFICATION',
    'participant',
    true,
    true,
    false,
    '{SUCCESS}',
    'WARNING',
    true
)
on conflict (action) do nothing;

-- =====================================================
-- 1. Verify required audit events
-- =====================================================

do $$
declare
    v_action text;
begin

    foreach v_action in array array[
        'BIOMETRIC_ENROLLED',
        'BIOMETRIC_REENROLLED',
        'BIOMETRIC_EXEMPTION_REQUESTED',
        'BIOMETRIC_EXEMPTION_APPROVED',
        'BIOMETRIC_EXEMPTION_REJECTED',
        'PARTICIPANT_VERIFIED',
        'PARTICIPANT_REJECTED',
        'PARTICIPANT_CORRECTION_REQUESTED',
        'PARTICIPANT_VERIFICATION_INVALIDATED'
    ]::text[]

    loop

        if not exists (
            select 1
            from private.audit_event_definitions
            where action = v_action
              and is_active = true
        ) then

            raise exception
                'Required audit event is missing: %',
                v_action;

        end if;

    end loop;

end;
$$;


-- =====================================================
-- 2. Resolve registered event configuration
-- =====================================================

create function private.record_biometric_verification_audit(

    p_action text,

    p_state_id uuid,

    p_participant_id uuid,

    p_actor_id uuid,

    p_state_verifier_required boolean

)

returns void

language plpgsql

security definer

set search_path = ''

as $$
declare

    v_definition record;

begin

    -- Never trust an actor ID without checking
    -- the authenticated administrator context.

    if auth.uid() is null

        or p_actor_id is distinct from auth.uid()

    then

        raise exception
            'Invalid biometric or verification audit actor'

            using errcode = '42501';

    end if;


    -- Verify participant state ownership.

    if not exists (

        select 1

        from public.participants p

        where p.id = p_participant_id

          and p.state_id = p_state_id

    ) then

        raise exception
            'Invalid participant audit scope'

            using errcode = '42501';

    end if;


    -- Only the assigned state administrator
    -- can perform protected review operations.

    if p_state_verifier_required then

        if private.can_verify_state(

            p_state_id

        ) is distinct from true then

            raise exception
                'Assigned state administrator required'

                using errcode = '42501';

        end if;

    else

        if private.can_access_state(

            p_state_id

        ) is distinct from true then

            raise exception
                'Unauthorized biometric audit scope'

                using errcode = '42501';

        end if;

    end if;


    -- Restrict this helper to the events
    -- belonging to this implementation.

    if p_action is null or p_action not in (

        'BIOMETRIC_ENROLLED',

        'BIOMETRIC_REENROLLED',

        'BIOMETRIC_EXEMPTION_REQUESTED',

        'BIOMETRIC_EXEMPTION_APPROVED',

        'BIOMETRIC_EXEMPTION_REJECTED',

        'PARTICIPANT_VERIFIED',

        'PARTICIPANT_REJECTED',

        'PARTICIPANT_CORRECTION_REQUESTED',

        'PARTICIPANT_VERIFICATION_INVALIDATED'

    ) then

        raise exception
            'Unsupported biometric or verification event'

            using errcode = '22023';

    end if;


    -- Use the centralized registry as the
    -- authoritative module and severity definition.

    select

        definition.module,

        definition.resource_type,

        definition.minimum_severity

    into strict v_definition

    from private.audit_event_definitions definition

    where definition.action = p_action

      and definition.is_active = true;


    -- This integration identifies the participant
    -- as the audited resource.

    if v_definition.resource_type

        is distinct from 'participant'

    then

        raise exception
            'Incompatible audit resource type for event: %',
            p_action

            using errcode = '22023';

    end if;


    -- No biometric payloads, personal information,
    -- medical descriptions or remarks are recorded.

    perform private.record_current_admin_audit_event(

        gen_random_uuid(),

        private.get_resource_audit_request_id(),

        v_definition.module::public.audit_module,

        p_action,

        v_definition.minimum_severity::public.audit_severity,

        p_state_id,

        'participant',

        p_participant_id,

        '{}'::text[],

        '{}'::jsonb

    );

end;
$$;


-- =====================================================
-- 3. Track successful fingerprint capture operations
-- =====================================================

create function private.track_biometric_capture_activity()

returns trigger

language plpgsql

security definer

set search_path = ''

as $$
declare

    v_participant_id uuid;

    v_action text;

    v_current_thumb_count integer;

    v_previous_success_exists boolean;

begin

    -- Failed capture attempts remain available in
    -- the dedicated biometric capture history.
    -- They must not generate successful enrolment events.

    if new.capture_status <> 'CAPTURED'

        or new.is_current is distinct from true

        or new.archived_at is not null

    then

        return new;

    end if;


    -- Resolve the participant through the
    -- enrolment record and verify state ownership.

    select enrollment.participant_id

    into strict v_participant_id

    from public.participant_biometric_enrollments enrollment

    where enrollment.id = new.enrollment_id

      and enrollment.state_id = new.state_id

      and enrollment.archived_at is null;


    -- Count the current successful thumbprints.

    select count(distinct capture.thumb_position)

    into v_current_thumb_count

    from public.participant_biometric_captures capture

    where capture.enrollment_id = new.enrollment_id

      and capture.state_id = new.state_id

      and capture.capture_status = 'CAPTURED'

      and capture.is_current = true

      and capture.archived_at is null;


    -- Enrolment is only complete after both
    -- left and right thumbprints are captured.

    if v_current_thumb_count <> 2 then

        return new;

    end if;


    -- Determine whether this thumb has a
    -- previously successful capture.

    select exists (

        select 1

        from public.participant_biometric_captures capture

        where capture.enrollment_id = new.enrollment_id

          and capture.state_id = new.state_id

          and capture.thumb_position = new.thumb_position

          and capture.capture_status = 'CAPTURED'

          and capture.id <> new.id

    )

    into v_previous_success_exists;


    if v_previous_success_exists then

        v_action := 'BIOMETRIC_REENROLLED';

    else

        v_action := 'BIOMETRIC_ENROLLED';

    end if;


    perform private.record_biometric_verification_audit(

        v_action,

        new.state_id,

        v_participant_id,

        new.captured_by,

        false

    );


    return new;

end;
$$;


-- =====================================================
-- 4. Track biometric exemption requests and decisions
-- =====================================================

create function private.track_biometric_exemption_activity()

returns trigger

language plpgsql

security definer

set search_path = ''

as $$
declare

    v_action text;

    v_actor_id uuid;

    v_requires_verifier boolean := false;

begin

    if tg_op = 'INSERT' then

        if new.status <> 'PENDING' then

            raise exception
                'New biometric exemption must be pending'

                using errcode = '22023';

        end if;


        v_action := 'BIOMETRIC_EXEMPTION_REQUESTED';

        v_actor_id := new.requested_by;


    elsif tg_op = 'UPDATE' then

        -- Exemption ownership cannot change.

        if old.participant_id is distinct from new.participant_id

            or old.state_id is distinct from new.state_id

        then

            raise exception
                'Biometric exemption ownership cannot change'

                using errcode = '42501';

        end if;


        -- Ignore updates that do not change status.

        if old.status is not distinct from new.status then

            return new;

        end if;


        if old.status <> 'PENDING' then

            raise exception
                'Completed biometric exemption cannot be reviewed again'

                using errcode = '22023';

        end if;


        case new.status

            when 'APPROVED' then

                v_action := 'BIOMETRIC_EXEMPTION_APPROVED';

            when 'REJECTED' then

                v_action := 'BIOMETRIC_EXEMPTION_REJECTED';

            else

                raise exception
                    'Unsupported biometric exemption transition'

                    using errcode = '22023';

        end case;


        v_actor_id := new.reviewed_by;

        v_requires_verifier := true;


    else

        raise exception
            'Unsupported biometric exemption audit operation'

            using errcode = '22023';

    end if;


    perform private.record_biometric_verification_audit(

        v_action,

        new.state_id,

        new.participant_id,

        v_actor_id,

        v_requires_verifier

    );


    return new;

end;
$$;


-- =====================================================
-- 5. Track participant verification decisions
-- =====================================================

create function private.track_participant_verification_activity()

returns trigger

language plpgsql

security definer

set search_path = ''

as $$
declare

    v_action text;

begin

    case new.decision::text

        when 'VERIFIED' then

            v_action := 'PARTICIPANT_VERIFIED';

        when 'REJECTED' then

            v_action := 'PARTICIPANT_REJECTED';

        when 'CORRECTION_REQUIRED' then

            v_action := 'PARTICIPANT_CORRECTION_REQUESTED';

        else

            raise exception
                'Unsupported participant verification decision'

                using errcode = '22023';

    end case;


    -- Every explicit verification decision
    -- must originate from the assigned state admin.

    perform private.record_biometric_verification_audit(

        v_action,

        new.state_id,

        new.participant_id,

        new.reviewed_by,

        true

    );


    return new;

end;
$$;


-- =====================================================
-- 6. Track verification invalidation
-- =====================================================

create function private.track_verification_invalidation()

returns trigger

language plpgsql

security definer

set search_path = ''

as $$
begin

    -- Only detect the transition away from a
    -- previously verified state.

    if old.verification_status::text <> 'VERIFIED'

        or new.verification_status

            is not distinct from old.verification_status

    then

        return new;

    end if;


    -- Explicit rejection and correction decisions
    -- are recorded by the verification history trigger.

    if new.verification_status::text in (

        'REJECTED',

        'CORRECTION_REQUIRED'

    ) then

        return new;

    end if;


    -- An authorized participant edit can invalidate
    -- verification without granting verification authority.

    perform private.record_biometric_verification_audit(

        'PARTICIPANT_VERIFICATION_INVALIDATED',

        new.state_id,

        new.id,

        auth.uid(),

        false

    );


    return new;

end;
$$;


-- =====================================================
-- 7. Protect internal functions
-- =====================================================

revoke all on function

    private.record_biometric_verification_audit(

        text,

        uuid,

        uuid,

        uuid,

        boolean

    )

from public, anon, authenticated, service_role;


revoke all on function

    private.track_biometric_capture_activity()

from public, anon, authenticated, service_role;


revoke all on function

    private.track_biometric_exemption_activity()

from public, anon, authenticated, service_role;


revoke all on function

    private.track_participant_verification_activity()

from public, anon, authenticated, service_role;


revoke all on function

    private.track_verification_invalidation()

from public, anon, authenticated, service_role;


-- =====================================================
-- 8. Install biometric capture audit trigger
-- =====================================================

create trigger npcms_audit_biometric_capture

after insert

on public.participant_biometric_captures

for each row

execute function private.track_biometric_capture_activity();


-- =====================================================
-- 9. Install biometric exemption audit trigger
-- =====================================================

create trigger npcms_audit_biometric_exemption

after insert or update

on public.participant_biometric_exemptions

for each row

execute function private.track_biometric_exemption_activity();


-- =====================================================
-- 10. Install verification history audit trigger
-- =====================================================

create trigger npcms_audit_verification_history

after insert

on public.participant_verification_history

for each row

execute function private.track_participant_verification_activity();


-- =====================================================
-- 11. Install verification invalidation audit trigger
-- =====================================================

create trigger npcms_audit_verification_invalidation

after update of verification_status

on public.participants

for each row

when (

    old.verification_status

    is distinct from new.verification_status

)

execute function private.track_verification_invalidation();


-- =====================================================
-- 12. Document internal functions
-- =====================================================

comment on function

    private.record_biometric_verification_audit(

        text,

        uuid,

        uuid,

        uuid,

        boolean

    )

is

'Records approved biometric and verification events
using authenticated administrator context and
centralized audit event definitions.';


comment on function

    private.track_biometric_capture_activity()

is

'Records completed two-thumb biometric enrolment
and subsequent successful thumbprint replacement.
No biometric payload is copied into audit metadata.';


comment on function

    private.track_biometric_exemption_activity()

is

'Records biometric exemption requests and authorized
state administrator review decisions.';


comment on function

    private.track_participant_verification_activity()

is

'Records explicit participant verification decisions
from the transactional verification history.';


comment on function

    private.track_verification_invalidation()

is

'Records verification invalidation when a previously
verified participant returns to a non-review status.';


commit;