begin;

-- =====================================================
-- NPCMS PHASE 3.11.1
-- CENTRALIZED AUDIT DATABASE FOUNDATION
-- =====================================================

-- =====================================================
-- 1. Audit module enumeration
-- =====================================================

create type public.audit_module as enum (
    'PARTICIPANTS',
    'SCHOOLS',
    'STATES',
    'SPORTS',
    'CHAMPIONSHIP_EVENTS',
    'BIOMETRICS',
    'VERIFICATION',
    'DOCUMENTS',
    'PHOTOS',
    'IMPORTS',
    'EXPORTS',
    'ID_CARDS',
    'ADMINISTRATORS',
    'AUTHENTICATION',
    'SETTINGS',
    'PROFILE',
    'SYSTEM'
);

-- =====================================================
-- 2. Audit outcome enumeration
-- =====================================================

create type public.audit_outcome as enum (
    'SUCCESS',
    'FAILURE',
    'DENIED'
);

-- =====================================================
-- 3. Audit severity enumeration
-- =====================================================

create type public.audit_severity as enum (
    'INFO',
    'WARNING',
    'CRITICAL'
);

-- =====================================================
-- 4. Restricted audit metadata validation
-- =====================================================

create function private.is_valid_audit_metadata(
    p_metadata jsonb
)

returns boolean

language plpgsql

immutable

set search_path = ''

as $$
declare

    v_key text;

    v_value jsonb;

    v_text text;

begin

    if p_metadata is null

        or jsonb_typeof(p_metadata) <> 'object'

    then

        return false;

    end if;

    if octet_length(p_metadata::text) > 4096 then

        return false;

    end if;

    for v_key, v_value in

        select key, value
        from jsonb_each(p_metadata)

    loop

        case

            when v_key in (
                'recordCount',
                'successCount',
                'failureCount',
                'skippedCount',
                'durationMs',
                'previousVersion',
                'newVersion'
            )

            then

                if jsonb_typeof(v_value) <> 'number' then

                    return false;

                end if;

                if (v_value #>> '{}')
                    !~ '^[0-9]{1,12}$'

                then

                    return false;

                end if;

            when v_key in (
                'previousStatus',
                'newStatus',
                'status',
                'reasonCode',
                'errorCode',
                'format',
                'source',
                'scope',
                'documentType',
                'biometricType'
            )

            then

                if jsonb_typeof(v_value) <> 'string' then

                    return false;

                end if;

                v_text := v_value #>> '{}';

                if v_text !~ '^[A-Z][A-Z0-9_]{0,63}$'

                then

                    return false;

                end if;

            when v_key in (
                'jobId',
                'previousStateId',
                'newStateId'
            )

            then

                if jsonb_typeof(v_value) = 'null' then

                    continue;

                end if;

                if jsonb_typeof(v_value) <> 'string' then

                    return false;

                end if;

                v_text := v_value #>> '{}';

                if v_text !~*
                    '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'

                then

                    return false;

                end if;

            when v_key in (
                'reused',
                'bulk',
                'previousActive',
                'newActive'
            )

            then

                if jsonb_typeof(v_value) <> 'boolean' then

                    return false;

                end if;

            else

                return false;

        end case;

    end loop;

    return true;

end;
$$;

-- =====================================================
-- 5. Changed field name validation
-- =====================================================

create function private.is_valid_audit_changed_fields(
    p_fields text[]
)

returns boolean

language plpgsql

immutable

set search_path = ''

as $$
declare

    v_field text;

begin

    if p_fields is null then

        return false;

    end if;

    if cardinality(p_fields) > 50 then

        return false;

    end if;

    if coalesce(array_ndims(p_fields), 1) > 1 then

        return false;

    end if;

    foreach v_field in array p_fields

    loop

        if v_field is null

            or v_field !~ '^[a-z][a-z0-9_]{0,63}$'

        then

            return false;

        end if;

    end loop;

    if cardinality(p_fields) <> (

        select count(distinct field_name)

        from unnest(p_fields) as fields(field_name)

    )

    then

        return false;

    end if;

    return true;

end;
$$;

-- =====================================================
-- 6. Centralized audit table
-- =====================================================

create table public.audit_logs (

    id uuid primary key
        default gen_random_uuid(),

    event_id uuid not null
        default gen_random_uuid(),

    request_id uuid,

    module public.audit_module not null,

    action text not null,

    outcome public.audit_outcome not null
        default 'SUCCESS',

    severity public.audit_severity not null
        default 'INFO',

    actor_user_id uuid,

    actor_role public.admin_role,

    actor_state_id uuid,

    state_id uuid,

    resource_type text not null,

    resource_id uuid,

    changed_fields text[] not null
        default '{}'::text[],

    metadata jsonb not null
        default '{}'::jsonb,

    occurred_at timestamptz not null
        default clock_timestamp(),

    recorded_at timestamptz not null
        default clock_timestamp(),

    constraint audit_logs_event_id_unique

        unique (event_id),

    constraint audit_logs_action_format

        check (
            action ~ '^[A-Z][A-Z0-9_]{1,79}$'
        ),

    constraint audit_logs_resource_type_format

        check (
            resource_type ~ '^[a-z][a-z0-9_]{0,63}$'
        ),

    constraint audit_logs_metadata_valid

        check (
            private.is_valid_audit_metadata(metadata)
        ),

    constraint audit_logs_changed_fields_valid

        check (
            private.is_valid_audit_changed_fields(
                changed_fields
            )
        ),

    constraint audit_logs_actor_identity_valid

        check (

            (
                actor_user_id is not null
            )

            or

            (
                actor_role is null

                and actor_state_id is null
            )

        ),

    constraint audit_logs_actor_scope_valid

        check (

            (
                actor_role is null

                and actor_state_id is null
            )

            or

            (
                actor_role = 'STATE_ADMIN'

                and actor_state_id is not null
            )

            or

            (
                actor_role in (
                    'SUPER_ADMIN',
                    'NATIONAL_ADMIN'
                )

                and actor_state_id is null
            )

        )

);

-- =====================================================
-- 7. Database indexes
-- =====================================================

-- Default chronological retrieval.

create index audit_logs_occurred_idx

on public.audit_logs (
    occurred_at desc,
    id desc
);

-- State-scoped audit retrieval.

create index audit_logs_state_occurred_idx

on public.audit_logs (
    state_id,
    occurred_at desc,
    id desc
);

-- Module-specific audit retrieval.

create index audit_logs_module_occurred_idx

on public.audit_logs (
    module,
    occurred_at desc,
    id desc
);

-- Administrator-specific audit retrieval.

create index audit_logs_actor_occurred_idx

on public.audit_logs (
    actor_user_id,
    occurred_at desc,
    id desc
)

where actor_user_id is not null;

-- Resource history retrieval.

create index audit_logs_resource_occurred_idx

on public.audit_logs (
    resource_type,
    resource_id,
    occurred_at desc
)

where resource_id is not null;

-- Correlated operation retrieval.

create index audit_logs_request_idx

on public.audit_logs (
    request_id
)

where request_id is not null;

-- Failed and denied operation retrieval.

create index audit_logs_unsuccessful_idx

on public.audit_logs (
    outcome,
    occurred_at desc
)

where outcome <> 'SUCCESS';

-- Significant security events.

create index audit_logs_severity_idx

on public.audit_logs (
    severity,
    occurred_at desc
)

where severity <> 'INFO';

-- =====================================================
-- 8. Enable row-level security
-- =====================================================

alter table public.audit_logs

enable row level security;

-- No direct application-level table access.
-- Authorized RPCs will be introduced in later phases.

revoke all privileges

on table public.audit_logs

from public, anon, authenticated, service_role;

-- =====================================================
-- 9. Prevent modification of existing audit records
-- =====================================================

create function private.prevent_audit_log_mutation()

returns trigger

language plpgsql

set search_path = ''

as $$
begin

    raise exception

        'Audit records cannot be modified or deleted'

        using errcode = '42501';

end;
$$;

create trigger audit_logs_immutable

before update or delete

on public.audit_logs

for each row

execute function private.prevent_audit_log_mutation();

-- =====================================================
-- 10. Prevent unrestricted truncation
-- =====================================================

create trigger audit_logs_prevent_truncate

before truncate

on public.audit_logs

for each statement

execute function private.prevent_audit_log_mutation();

-- =====================================================
-- 11. Restrict internal function execution
-- =====================================================

revoke all on function

    private.is_valid_audit_metadata(jsonb)

from public, anon, authenticated, service_role;

revoke all on function

    private.is_valid_audit_changed_fields(text[])

from public, anon, authenticated, service_role;

revoke all on function

    private.prevent_audit_log_mutation()

from public, anon, authenticated, service_role;

-- =====================================================
-- 12. Database documentation
-- =====================================================

comment on table public.audit_logs is

'Centralized append-only NPCMS audit event storage.
Direct application access is prohibited.
Sensitive personal data and credentials must not be stored.';

comment on column public.audit_logs.event_id is

'Unique event identifier for duplicate-event protection.';

comment on column public.audit_logs.request_id is

'Correlates multiple events belonging to one operation.';

comment on column public.audit_logs.actor_state_id is

'Historical state assignment of the actor at event time.';

comment on column public.audit_logs.state_id is

'State scope of the affected resource, not the actor.';

comment on column public.audit_logs.changed_fields is

'Names of modified fields only. Do not store field values.';

comment on column public.audit_logs.metadata is

'Restricted structured operational metadata.';

comment on column public.audit_logs.occurred_at is

'Timestamp at which the event occurred.';

comment on column public.audit_logs.recorded_at is

'Timestamp at which the event was recorded.';

commit;