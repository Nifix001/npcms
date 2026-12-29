-- =====================================================
-- NPCMS PHASE 3.11.4
-- BIOMETRIC AND VERIFICATION AUDIT SECURITY CHECKS
-- =====================================================


-- =====================================================
-- 1. Verify audit trigger installation
-- =====================================================

select

    event_object_table,

    trigger_name,

    action_timing,

    event_manipulation

from information_schema.triggers

where event_object_schema = 'public'

and trigger_name in (

    'npcms_audit_biometric_capture',

    'npcms_audit_biometric_exemption',

    'npcms_audit_verification_history',

    'npcms_audit_verification_invalidation'

)

order by

    event_object_table,

    event_manipulation;


-- =====================================================
-- 2. Verify enabled trigger status
-- =====================================================

select

    relation.relname as table_name,

    trigger.tgname as trigger_name,

    trigger.tgenabled as enabled_status

from pg_trigger trigger

join pg_class relation

    on relation.oid = trigger.tgrelid

join pg_namespace namespace

    on namespace.oid = relation.relnamespace

where namespace.nspname = 'public'

and trigger.tgname in (

    'npcms_audit_biometric_capture',

    'npcms_audit_biometric_exemption',

    'npcms_audit_verification_history',

    'npcms_audit_verification_invalidation'

)

and not trigger.tgisinternal;


-- Expected: four enabled triggers.


-- =====================================================
-- 3. Verify internal function permissions
-- =====================================================

select

    procedure.proname as function_name,

    procedure.prosecdef as security_definer,

    has_function_privilege(

        'anon',

        procedure.oid,

        'EXECUTE'

    ) as anonymous_execute,

    has_function_privilege(

        'authenticated',

        procedure.oid,

        'EXECUTE'

    ) as authenticated_execute,

    has_function_privilege(

        'service_role',

        procedure.oid,

        'EXECUTE'

    ) as service_role_execute

from pg_proc procedure

join pg_namespace namespace

    on namespace.oid = procedure.pronamespace

where namespace.nspname = 'private'

and procedure.proname in (

    'record_biometric_verification_audit',

    'track_biometric_capture_activity',

    'track_biometric_exemption_activity',

    'track_participant_verification_activity',

    'track_verification_invalidation'

)

order by procedure.proname;


-- Expected: all direct execution permissions false.


-- =====================================================
-- 4. Inspect biometric and verification audit counts
-- =====================================================

select

    module,

    action,

    count(*) as event_count

from public.audit_logs

where action in (

    'BIOMETRIC_ENROLLED',

    'BIOMETRIC_REENROLLED',

    'BIOMETRIC_EXEMPTION_REQUESTED',

    'BIOMETRIC_EXEMPTION_APPROVED',

    'BIOMETRIC_EXEMPTION_REJECTED',

    'PARTICIPANT_VERIFIED',

    'PARTICIPANT_REJECTED',

    'PARTICIPANT_CORRECTION_REQUESTED',

    'PARTICIPANT_VERIFICATION_INVALIDATED'

)

group by module, action

order by module, action;


-- =====================================================
-- 5. Inspect recent audit events
-- =====================================================

select

    id,

    action,

    actor_user_id,

    actor_role,

    actor_state_id,

    state_id,

    resource_id,

    outcome,

    severity,

    occurred_at

from public.audit_logs

where action in (

    'BIOMETRIC_ENROLLED',

    'BIOMETRIC_REENROLLED',

    'BIOMETRIC_EXEMPTION_REQUESTED',

    'BIOMETRIC_EXEMPTION_APPROVED',

    'BIOMETRIC_EXEMPTION_REJECTED',

    'PARTICIPANT_VERIFIED',

    'PARTICIPANT_REJECTED',

    'PARTICIPANT_CORRECTION_REQUESTED',

    'PARTICIPANT_VERIFICATION_INVALIDATED'

)

order by occurred_at desc

limit 50;


-- =====================================================
-- 6. Detect unauthorized review actors
-- =====================================================

select

    id,

    action,

    actor_user_id,

    actor_role,

    actor_state_id,

    state_id

from public.audit_logs

where action in (

    'BIOMETRIC_EXEMPTION_APPROVED',

    'BIOMETRIC_EXEMPTION_REJECTED',

    'PARTICIPANT_VERIFIED',

    'PARTICIPANT_REJECTED',

    'PARTICIPANT_CORRECTION_REQUESTED'

)

and (

    actor_role is distinct from 'STATE_ADMIN'

    or actor_state_id is distinct from state_id

);


-- Expected: zero rows.


-- =====================================================
-- 7. Detect missing participant or actor information
-- =====================================================

select

    id,

    action,

    actor_user_id,

    resource_id,

    state_id

from public.audit_logs

where action in (

    'BIOMETRIC_ENROLLED',

    'BIOMETRIC_REENROLLED',

    'BIOMETRIC_EXEMPTION_REQUESTED',

    'BIOMETRIC_EXEMPTION_APPROVED',

    'BIOMETRIC_EXEMPTION_REJECTED',

    'PARTICIPANT_VERIFIED',

    'PARTICIPANT_REJECTED',

    'PARTICIPANT_CORRECTION_REQUESTED',

    'PARTICIPANT_VERIFICATION_INVALIDATED'

)

and (

    actor_user_id is null

    or resource_id is null

    or state_id is null

    or resource_type is distinct from 'participant'

);


-- Expected: zero rows for new events.


-- =====================================================
-- 8. Detect cross-state audit violations
-- =====================================================

select

    id,

    action,

    actor_state_id,

    state_id

from public.audit_logs

where actor_role = 'STATE_ADMIN'

and (

    action like 'BIOMETRIC_%'

    or action in (

        'PARTICIPANT_VERIFIED',

        'PARTICIPANT_REJECTED',

        'PARTICIPANT_CORRECTION_REQUESTED',

        'PARTICIPANT_VERIFICATION_INVALIDATED'

    )

)

and actor_state_id is distinct from state_id;


-- Expected: zero rows.


-- =====================================================
-- 9. Verify metadata minimization
-- =====================================================

select

    id,

    action

from public.audit_logs

where action in (

    'BIOMETRIC_ENROLLED',

    'BIOMETRIC_REENROLLED',

    'BIOMETRIC_EXEMPTION_REQUESTED',

    'BIOMETRIC_EXEMPTION_APPROVED',

    'BIOMETRIC_EXEMPTION_REJECTED',

    'PARTICIPANT_VERIFIED',

    'PARTICIPANT_REJECTED',

    'PARTICIPANT_CORRECTION_REQUESTED',

    'PARTICIPANT_VERIFICATION_INVALIDATED'

)

and metadata is distinct from '{}'::jsonb;


-- Expected: zero rows for events from this implementation.
-- Historical integrations may have different metadata.


-- =====================================================
-- 10. Check participant resource state consistency
-- =====================================================

select

    audit.id,

    audit.action,

    audit.resource_id,

    audit.state_id as audit_state_id,

    participant.state_id as participant_state_id

from public.audit_logs audit

join public.participants participant

    on participant.id = audit.resource_id

where audit.resource_type = 'participant'

and (

    audit.action like 'BIOMETRIC_%'

    or audit.action in (

        'PARTICIPANT_VERIFIED',

        'PARTICIPANT_REJECTED',

        'PARTICIPANT_CORRECTION_REQUESTED',

        'PARTICIPANT_VERIFICATION_INVALIDATED'

    )

)

and audit.state_id is distinct from participant.state_id;


-- Expected: zero rows under the current
-- immutable participant state assignment policy.