-- =====================================================
-- NPCMS PHASE 3.11.3
-- PARTICIPANT AND SCHOOL AUDIT SECURITY CHECKS
-- =====================================================


-- =====================================================
-- 1. Verify installed audit triggers
-- =====================================================

select

    event_object_table,

    trigger_name,

    action_timing,

    event_manipulation,

    action_statement

from information_schema.triggers

where event_object_schema = 'public'

and trigger_name in (

    'npcms_audit_participant_activity',

    'npcms_audit_school_activity'

)

order by

    event_object_table,

    event_manipulation;


-- Expected:
-- participants: AFTER INSERT and AFTER UPDATE
-- schools: AFTER INSERT and AFTER UPDATE


-- =====================================================
-- 2. Verify triggers are enabled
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

    'npcms_audit_participant_activity',

    'npcms_audit_school_activity'

)

and not trigger.tgisinternal;


-- Expected: enabled_status = O.


-- =====================================================
-- 3. Verify auditable field definitions
-- =====================================================

select

    private.participant_auditable_fields()

        as participant_fields,

    private.school_auditable_fields()

        as school_fields;


-- =====================================================
-- 4. Verify function permissions
-- =====================================================

select

    namespace.nspname as schema_name,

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

    'participant_auditable_fields',

    'school_auditable_fields',

    'get_auditable_changed_fields',

    'get_resource_audit_request_id',

    'track_participant_activity',

    'track_school_activity'

)

order by procedure.proname;


-- Expected:
-- All direct execution permissions false.


-- =====================================================
-- 5. Verify event definitions
-- =====================================================

select

    action,

    module,

    resource_type,

    requires_state,

    requires_resource,

    allow_system_actor,

    allowed_outcomes,

    minimum_severity

from private.audit_event_definitions

where action in (

    'PARTICIPANT_CREATED',

    'PARTICIPANT_UPDATED',

    'PARTICIPANT_ARCHIVED',

    'SCHOOL_CREATED',

    'SCHOOL_UPDATED',

    'SCHOOL_ARCHIVED'

)

order by module, action;


-- =====================================================
-- 6. Count recorded resource activity
-- =====================================================

select

    module,

    action,

    count(*) as event_count

from public.audit_logs

where action in (

    'PARTICIPANT_CREATED',

    'PARTICIPANT_UPDATED',

    'PARTICIPANT_ARCHIVED',

    'SCHOOL_CREATED',

    'SCHOOL_UPDATED',

    'SCHOOL_ARCHIVED'

)

group by module, action

order by module, action;


-- =====================================================
-- 7. Inspect recent resource audit records
-- =====================================================

select

    id,

    event_id,

    request_id,

    module,

    action,

    actor_user_id,

    actor_role,

    actor_state_id,

    state_id,

    resource_type,

    resource_id,

    changed_fields,

    outcome,

    severity,

    occurred_at

from public.audit_logs

where action in (

    'PARTICIPANT_CREATED',

    'PARTICIPANT_UPDATED',

    'PARTICIPANT_ARCHIVED',

    'SCHOOL_CREATED',

    'SCHOOL_UPDATED',

    'SCHOOL_ARCHIVED'

)

order by occurred_at desc

limit 30;


-- =====================================================
-- 8. Check cross-state administrator violations
-- =====================================================

select

    id,

    action,

    actor_user_id,

    actor_state_id,

    state_id

from public.audit_logs

where module in (

    'PARTICIPANTS',

    'SCHOOLS'

)

and actor_role = 'STATE_ADMIN'

and actor_state_id is distinct from state_id;


-- Expected: zero rows.


-- =====================================================
-- 9. Check missing actor or resource information
-- =====================================================

select

    id,

    action,

    actor_user_id,

    state_id,

    resource_id

from public.audit_logs

where action in (

    'PARTICIPANT_CREATED',

    'PARTICIPANT_UPDATED',

    'PARTICIPANT_ARCHIVED',

    'SCHOOL_CREATED',

    'SCHOOL_UPDATED',

    'SCHOOL_ARCHIVED'

)

and (

    actor_user_id is null

    or state_id is null

    or resource_id is null

);


-- Expected: zero rows.


-- =====================================================
-- 10. Check duplicate event identifiers
-- =====================================================

select

    event_id,

    count(*) as duplicate_count

from public.audit_logs

group by event_id

having count(*) > 1;


-- Expected: zero rows.


-- =====================================================
-- 11. Check invalid participant changed fields
-- =====================================================

select

    audit.id,

    audit.action,

    fields.field_name

from public.audit_logs audit

cross join lateral unnest(

    audit.changed_fields

) as fields(field_name)

where audit.action = 'PARTICIPANT_UPDATED'

and not (

    fields.field_name = any(

        private.participant_auditable_fields()

    )

);


-- Expected: zero rows for events from this implementation.


-- =====================================================
-- 12. Check invalid school changed fields
-- =====================================================

select

    audit.id,

    audit.action,

    fields.field_name

from public.audit_logs audit

cross join lateral unnest(

    audit.changed_fields

) as fields(field_name)

where audit.action = 'SCHOOL_UPDATED'

and not (

    fields.field_name = any(

        private.school_auditable_fields()

    )

);


-- Expected: zero rows for events from this implementation.


-- =====================================================
-- 13. Check unexpected resource event metadata
-- =====================================================

select

    id,

    action

from public.audit_logs

where action in (

    'PARTICIPANT_CREATED',

    'PARTICIPANT_UPDATED',

    'PARTICIPANT_ARCHIVED',

    'SCHOOL_CREATED',

    'SCHOOL_UPDATED',

    'SCHOOL_ARCHIVED'

)

and metadata <> '{}'::jsonb;


-- New events generated by these triggers use empty metadata.
-- Older events or other trusted integrations may differ.