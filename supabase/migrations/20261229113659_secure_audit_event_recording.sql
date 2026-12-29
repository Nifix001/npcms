begin;

-- =====================================================
-- NPCMS PHASE 3.11.2
-- SECURE AUDIT EVENT RECORDING INFRASTRUCTURE
-- =====================================================


-- =====================================================
-- 1. Internal audit event registry
-- =====================================================

create table private.audit_event_definitions (

    action text primary key,

    module public.audit_module not null,

    resource_type text not null,

    requires_state boolean not null
        default true,

    requires_resource boolean not null
        default true,

    allow_system_actor boolean not null
        default false,

    allowed_outcomes public.audit_outcome[] not null,

    minimum_severity public.audit_severity not null
        default 'INFO',

    is_active boolean not null
        default true,

    created_at timestamptz not null
        default now(),

    constraint audit_event_definition_action_valid
        check (
            action ~ '^[A-Z][A-Z0-9_]{1,79}$'
        ),

    constraint audit_event_definition_resource_valid
        check (
            resource_type ~ '^[a-z][a-z0-9_]{0,63}$'
        ),

    constraint audit_event_definition_outcomes_valid
        check (
            cardinality(allowed_outcomes) > 0
            and array_position(
                allowed_outcomes,
                null
            ) is null
        )

);


alter table private.audit_event_definitions

enable row level security;


revoke all privileges

on table private.audit_event_definitions

from public, anon, authenticated, service_role;


-- =====================================================
-- 2. Register supported audit events
-- =====================================================

insert into private.audit_event_definitions (

    action,

    module,

    resource_type,

    requires_state,

    requires_resource,

    allow_system_actor,

    allowed_outcomes,

    minimum_severity

)

values

-- Participants

(
    'PARTICIPANT_CREATED',
    'PARTICIPANTS',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'PARTICIPANT_UPDATED',
    'PARTICIPANTS',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'PARTICIPANT_ARCHIVED',
    'PARTICIPANTS',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'WARNING'
),

-- Schools

(
    'SCHOOL_CREATED',
    'SCHOOLS',
    'school',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'SCHOOL_UPDATED',
    'SCHOOLS',
    'school',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'SCHOOL_ARCHIVED',
    'SCHOOLS',
    'school',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'WARNING'
),

-- States

(
    'STATE_UPDATED',
    'STATES',
    'state',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

-- Sports

(
    'SPORT_CREATED',
    'SPORTS',
    'sport',
    false, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'SPORT_UPDATED',
    'SPORTS',
    'sport',
    false, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

-- Championship events

(
    'CHAMPIONSHIP_EVENT_CREATED',
    'CHAMPIONSHIP_EVENTS',
    'championship_event',
    false, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'CHAMPIONSHIP_EVENT_UPDATED',
    'CHAMPIONSHIP_EVENTS',
    'championship_event',
    false, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

-- Biometrics

(
    'BIOMETRIC_ENROLLED',
    'BIOMETRICS',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'BIOMETRIC_EXEMPTION_REQUESTED',
    'BIOMETRICS',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'BIOMETRIC_EXEMPTION_APPROVED',
    'BIOMETRICS',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'WARNING'
),

(
    'BIOMETRIC_EXEMPTION_REJECTED',
    'BIOMETRICS',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'WARNING'
),

-- Verification

(
    'PARTICIPANT_VERIFIED',
    'VERIFICATION',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'PARTICIPANT_REJECTED',
    'VERIFICATION',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'WARNING'
),

(
    'PARTICIPANT_CORRECTION_REQUESTED',
    'VERIFICATION',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

-- Documents

(
    'DOCUMENT_UPLOADED',
    'DOCUMENTS',
    'document',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'DOCUMENT_REPLACED',
    'DOCUMENTS',
    'document',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

-- Passport photographs

(
    'PASSPORT_PHOTO_UPLOADED',
    'PHOTOS',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'PASSPORT_PHOTO_REPLACED',
    'PHOTOS',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

-- Imports

(
    'IMPORT_JOB_CREATED',
    'IMPORTS',
    'import_job',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'IMPORT_JOB_COMPLETED',
    'IMPORTS',
    'import_job',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'IMPORT_JOB_FAILED',
    'IMPORTS',
    'import_job',
    true, true, false,
    array['FAILURE']::public.audit_outcome[],
    'WARNING'
),

(
    'IMPORT_JOB_CANCELLED',
    'IMPORTS',
    'import_job',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'WARNING'
),

-- Exports

(
    'EXPORT_JOB_CREATED',
    'EXPORTS',
    'export_job',
    false, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'EXPORT_JOB_COMPLETED',
    'EXPORTS',
    'export_job',
    false, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'EXPORT_JOB_FAILED',
    'EXPORTS',
    'export_job',
    false, true, false,
    array['FAILURE']::public.audit_outcome[],
    'WARNING'
),

(
    'EXPORT_DOWNLOAD_AUTHORIZED',
    'EXPORTS',
    'export_job',
    false, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

-- ID cards

(
    'ID_CARD_GENERATED',
    'ID_CARDS',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'ID_CARD_REVOKED',
    'ID_CARDS',
    'participant',
    true, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'WARNING'
),

-- Authentication

(
    'PASSWORD_CHANGED',
    'AUTHENTICATION',
    'administrator',
    false, true, false,
    array['SUCCESS']::public.audit_outcome[],
    'WARNING'
),

-- Settings

(
    'PLATFORM_SETTINGS_UPDATED',
    'SETTINGS',
    'platform_settings',
    false, false, false,
    array['SUCCESS']::public.audit_outcome[],
    'WARNING'
),

-- Security events

(
    'OPERATION_FAILED',
    'SYSTEM',
    'operation',
    false, false, false,
    array['FAILURE']::public.audit_outcome[],
    'WARNING'
),

(
    'ACCESS_DENIED',
    'SYSTEM',
    'operation',
    false, false, false,
    array['DENIED']::public.audit_outcome[],
    'WARNING'
),

-- Internal system events

(
    'SYSTEM_MAINTENANCE_COMPLETED',
    'SYSTEM',
    'system',
    false, false, true,
    array['SUCCESS']::public.audit_outcome[],
    'INFO'
),

(
    'SYSTEM_MAINTENANCE_FAILED',
    'SYSTEM',
    'system',
    false, false, true,
    array['FAILURE']::public.audit_outcome[],
    'WARNING'
);


-- =====================================================
-- 3. Internal audit recording function
-- =====================================================

create function private.record_audit_event(

    p_actor_user_id uuid,

    p_event_id uuid,

    p_request_id uuid,

    p_module public.audit_module,

    p_action text,

    p_outcome public.audit_outcome,

    p_severity public.audit_severity,

    p_state_id uuid,

    p_resource_type text,

    p_resource_id uuid,

    p_changed_fields text[],

    p_metadata jsonb

)

returns jsonb

language plpgsql

security definer

set search_path = ''

as $$
declare

    v_definition
        private.audit_event_definitions%rowtype;

    v_existing
        public.audit_logs%rowtype;

    v_actor_role public.admin_role;

    v_actor_state_id uuid;

    v_profile_active boolean;

    v_membership_active boolean;

    v_audit_id uuid;

    v_occurred_at timestamptz;

    v_changed_fields text[];

    v_metadata jsonb;

begin

    -- Required parameters.

    if p_event_id is null

        or p_module is null

        or p_action is null

        or p_outcome is null

        or p_severity is null

        or p_resource_type is null

    then

        raise exception 'Missing audit event parameters'

            using errcode = '22023';

    end if;


    -- Retrieve the registered event definition.

    select *

    into v_definition

    from private.audit_event_definitions

    where action = p_action

    and is_active = true;


    if not found then

        raise exception 'Unsupported audit event'

            using errcode = '22023';

    end if;


    -- Validate the module and resource combination.

    if v_definition.module <> p_module

        or v_definition.resource_type <> p_resource_type

    then

        raise exception 'Invalid audit event definition'

            using errcode = '22023';

    end if;


    -- Validate the event outcome.

    if not (

        p_outcome = any(
            v_definition.allowed_outcomes
        )

    ) then

        raise exception 'Unsupported audit outcome'

            using errcode = '22023';

    end if;


    -- Severity must meet the registered minimum.

    if p_severity < v_definition.minimum_severity then

        raise exception 'Insufficient audit severity'

            using errcode = '22023';

    end if;


    -- Validate required state and resource identifiers.

    if v_definition.requires_state

        and p_state_id is null

    then

        raise exception 'Audit state scope is required'

            using errcode = '22023';

    end if;


    if v_definition.requires_resource

        and p_resource_id is null

    then

        raise exception 'Audit resource is required'

            using errcode = '22023';

    end if;


    -- Normalize metadata.

    v_metadata := coalesce(
        p_metadata,
        '{}'::jsonb
    );


    if not private.is_valid_audit_metadata(
        v_metadata
    ) then

        raise exception 'Invalid audit metadata'

            using errcode = '22023';

    end if;


    -- Normalize and validate changed fields.

    v_changed_fields := coalesce(
        p_changed_fields,
        '{}'::text[]
    );


    if not private.is_valid_audit_changed_fields(
        v_changed_fields
    ) then

        raise exception 'Invalid audit changed fields'

            using errcode = '22023';

    end if;


    -- Canonical field ordering for idempotency.

    select coalesce(

        array_agg(field_name order by field_name),

        '{}'::text[]

    )

    into v_changed_fields

    from unnest(v_changed_fields)
        as fields(field_name);


    -- Validate the affected state, if supplied.

    if p_state_id is not null

        and not exists (

            select 1

            from public.states

            where id = p_state_id

        )

    then

        raise exception 'Invalid audit state'

            using errcode = '22023';

    end if;


    -- Resolve trusted actor identity.

    if p_actor_user_id is null then

        if not v_definition.allow_system_actor then

            raise exception 'Audit actor is required'

                using errcode = '42501';

        end if;

    else

        select

            membership.role,

            membership.state_id,

            membership.is_active,

            profile.is_active

        into

            v_actor_role,

            v_actor_state_id,

            v_membership_active,

            v_profile_active

        from public.admin_memberships
            as membership

        join public.profiles
            as profile

            on profile.id = membership.user_id

        where membership.user_id = p_actor_user_id;


        if not found

            or not coalesce(
                v_membership_active,
                false
            )

            or not coalesce(
                v_profile_active,
                false
            )

        then

            raise exception 'Inactive or invalid audit actor'

                using errcode = '42501';

        end if;


        -- Enforce valid state administrator scope.

        if v_actor_role = 'STATE_ADMIN' then

            if v_actor_state_id is null

                or not exists (

                    select 1

                    from public.states

                    where id = v_actor_state_id

                    and is_active = true

                )

            then

                raise exception 'Invalid administrator state'

                    using errcode = '42501';

            end if;


            if p_state_id is distinct from
                v_actor_state_id

            then

                raise exception 'Audit state access denied'

                    using errcode = '42501';

            end if;

        end if;


        -- Protect national-only event definitions.

        if v_actor_role = 'STATE_ADMIN'

            and p_module in (

                'STATES',

                'SPORTS',

                'CHAMPIONSHIP_EVENTS',

                'SETTINGS'

            )

        then

            raise exception 'Audit module access denied'

                using errcode = '42501';

        end if;


        -- Verification and exemption decisions belong
        -- exclusively to assigned state administrators.

        if p_action in (

            'PARTICIPANT_VERIFIED',

            'PARTICIPANT_REJECTED',

            'PARTICIPANT_CORRECTION_REQUESTED',

            'BIOMETRIC_EXEMPTION_APPROVED',

            'BIOMETRIC_EXEMPTION_REJECTED'

        )

        and v_actor_role <> 'STATE_ADMIN'

        then

            raise exception 'State verifier required'

                using errcode = '42501';

        end if;


        -- Password events must target the actor.

        if p_action = 'PASSWORD_CHANGED'

            and p_resource_id is distinct from
                p_actor_user_id

        then

            raise exception 'Invalid password event target'

                using errcode = '42501';

        end if;

    end if;


    -- Serialize concurrent attempts using the same
    -- event identifier.

    perform pg_advisory_xact_lock(

        hashtextextended(

            'npcms:audit:' || p_event_id::text,

            0

        )

    );


    -- Check whether this event has already been recorded.

    select *

    into v_existing

    from public.audit_logs

    where event_id = p_event_id;


    if found then

        if

            v_existing.actor_user_id
                is distinct from p_actor_user_id

            or v_existing.request_id
                is distinct from p_request_id

            or v_existing.module
                is distinct from p_module

            or v_existing.action
                is distinct from p_action

            or v_existing.outcome
                is distinct from p_outcome

            or v_existing.severity
                is distinct from p_severity

            or v_existing.state_id
                is distinct from p_state_id

            or v_existing.resource_type
                is distinct from p_resource_type

            or v_existing.resource_id
                is distinct from p_resource_id

            or v_existing.changed_fields
                is distinct from v_changed_fields

            or v_existing.metadata
                is distinct from v_metadata

        then

            raise exception 'Audit event identifier conflict'

                using errcode = '23505';

        end if;


        return jsonb_build_object(

            'id',
            v_existing.id,

            'eventId',
            v_existing.event_id,

            'occurredAt',
            v_existing.occurred_at,

            'reused',
            true

        );

    end if;


    -- Insert the immutable audit record.

    insert into public.audit_logs (

        event_id,

        request_id,

        module,

        action,

        outcome,

        severity,

        actor_user_id,

        actor_role,

        actor_state_id,

        state_id,

        resource_type,

        resource_id,

        changed_fields,

        metadata

    )

    values (

        p_event_id,

        p_request_id,

        p_module,

        p_action,

        p_outcome,

        p_severity,

        p_actor_user_id,

        v_actor_role,

        v_actor_state_id,

        p_state_id,

        p_resource_type,

        p_resource_id,

        v_changed_fields,

        v_metadata

    )

    returning

        id,

        occurred_at

    into

        v_audit_id,

        v_occurred_at;


    return jsonb_build_object(

        'id',
        v_audit_id,

        'eventId',
        p_event_id,

        'occurredAt',
        v_occurred_at,

        'reused',
        false

    );

end;
$$;


-- =====================================================
-- 4. Transactional recording helper
-- =====================================================

create function private.record_current_admin_audit_event(

    p_event_id uuid,

    p_request_id uuid,

    p_module public.audit_module,

    p_action text,

    p_severity public.audit_severity,

    p_state_id uuid,

    p_resource_type text,

    p_resource_id uuid,

    p_changed_fields text[],

    p_metadata jsonb

)

returns jsonb

language plpgsql

security definer

set search_path = ''

as $$
begin

    if auth.uid() is null then

        raise exception 'Authentication required'

            using errcode = '42501';

    end if;


    return private.record_audit_event(

        auth.uid(),

        p_event_id,

        p_request_id,

        p_module,

        p_action,

        'SUCCESS',

        p_severity,

        p_state_id,

        p_resource_type,

        p_resource_id,

        p_changed_fields,

        p_metadata

    );

end;
$$;


-- =====================================================
-- 5. Trusted backend recording RPC
-- =====================================================

create function public.record_backend_audit_event(

    p_actor_user_id uuid,

    p_event_id uuid,

    p_module public.audit_module,

    p_action text,

    p_outcome public.audit_outcome,

    p_severity public.audit_severity,

    p_resource_type text,

    p_request_id uuid default null,

    p_state_id uuid default null,

    p_resource_id uuid default null,

    p_changed_fields text[] default '{}'::text[],

    p_metadata jsonb default '{}'::jsonb

)

returns jsonb

language plpgsql

security definer

set search_path = ''

as $$
begin

    -- This function must only be invoked using the
    -- trusted service-role client.

    if auth.role() is distinct from 'service_role' then

        raise exception 'Trusted backend access required'

            using errcode = '42501';

    end if;


    return private.record_audit_event(

        p_actor_user_id,

        p_event_id,

        p_request_id,

        p_module,

        p_action,

        p_outcome,

        p_severity,

        p_state_id,

        p_resource_type,

        p_resource_id,

        p_changed_fields,

        p_metadata

    );

end;
$$;


-- =====================================================
-- 6. Protect internal function execution
-- =====================================================

revoke all on function

    private.record_audit_event(

        uuid,

        uuid,

        uuid,

        public.audit_module,

        text,

        public.audit_outcome,

        public.audit_severity,

        uuid,

        text,

        uuid,

        text[],

        jsonb

    )

from public, anon, authenticated, service_role;


revoke all on function

    private.record_current_admin_audit_event(

        uuid,

        uuid,

        public.audit_module,

        text,

        public.audit_severity,

        uuid,

        text,

        uuid,

        text[],

        jsonb

    )

from public, anon, authenticated, service_role;


revoke all on function

    public.record_backend_audit_event(

        uuid,

        uuid,

        public.audit_module,

        text,

        public.audit_outcome,

        public.audit_severity,

        text,

        uuid,

        uuid,

        uuid,

        text[],

        jsonb

    )

from public, anon, authenticated, service_role;


grant execute on function

    public.record_backend_audit_event(

        uuid,

        uuid,

        public.audit_module,

        text,

        public.audit_outcome,

        public.audit_severity,

        text,

        uuid,

        uuid,

        uuid,

        text[],

        jsonb

    )

to service_role;


-- =====================================================
-- 7. Database documentation
-- =====================================================

comment on table private.audit_event_definitions is

'Internal registry of supported NPCMS audit events.
Event definitions are managed through migrations.';


comment on function private.record_audit_event(

    uuid,

    uuid,

    uuid,

    public.audit_module,

    text,

    public.audit_outcome,

    public.audit_severity,

    uuid,

    text,

    uuid,

    text[],

    jsonb

) is

'Trusted internal audit recorder with actor validation,
state scope validation and idempotent event insertion.';


commit;