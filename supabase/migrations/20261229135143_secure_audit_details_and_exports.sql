begin;

-- =====================================================
-- NPCMS PHASE 3.11.8
-- SECURE AUDIT EVENT DETAILS AND EXPORT RECORDING
-- =====================================================

-- 1. Register the audit export event.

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
values (
    'AUDIT_EXPORT_GENERATED',
    'SYSTEM',
    'audit_export',
    false,
    true,
    false,
    '{SUCCESS}',
    'WARNING',
    true
)
on conflict (action) do nothing;


-- 2. Secure individual audit event retrieval.

create function public.get_audit_event_details(
    p_source text,
    p_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_event record;
    v_request_id uuid;
    v_changed_fields text[] := '{}'::text[];
    v_metadata jsonb := '{}'::jsonb;
    v_recorded_at timestamptz;
begin

    if auth.uid() is null
        or private.current_admin_role() is null
    then
        raise exception 'Active administrator required'
            using errcode = '42501';
    end if;

    if p_source is null
        or p_source not in (
            'CENTRALIZED',
            'ADMINISTRATOR_ACTIVITY',
            'SUPABASE_AUTH'
        )
        or p_id is null
    then
        raise exception 'Invalid audit identifier'
            using errcode = '22023';
    end if;

    -- Reuse the existing authorized history.
    -- Do not query an unrestricted source first.

    select
        a.*,
        s.name as state_name
    into v_event
    from private.unified_visible_audit_history a
    left join public.states s
        on s.id = a.state_id
    where a.audit_source = p_source
    and a.id = p_id;

    if not found then
        return null;
    end if;

    if p_source = 'CENTRALIZED' then

        select
            a.request_id,
            a.changed_fields,
            a.metadata,
            a.recorded_at
        into
            v_request_id,
            v_changed_fields,
            v_metadata,
            v_recorded_at
        from public.audit_logs a
        where a.id = p_id;

    elsif p_source = 'ADMINISTRATOR_ACTIVITY' then

        select
            a.request_id,
            a.changed_fields,
            a.metadata,
            a.recorded_at
        into
            v_request_id,
            v_changed_fields,
            v_metadata,
            v_recorded_at
        from private.visible_administrator_audit_history a
        where a.id = p_id;

    end if;

    -- Native authentication payloads are deliberately
    -- not retrieved.

    v_changed_fields := coalesce(
        v_changed_fields,
        '{}'::text[]
    );

    v_metadata := coalesce(
        v_metadata,
        '{}'::jsonb
    );

    if not private.is_valid_audit_metadata(
        v_metadata
    ) then
        v_metadata := '{}'::jsonb;
    end if;

    if not private.is_valid_audit_changed_fields(
        v_changed_fields
    ) then
        v_changed_fields := '{}'::text[];
    end if;

    return jsonb_build_object(
        'id', v_event.id,
        'eventId', v_event.event_id,
        'requestId', v_request_id,
        'module', v_event.module,
        'action', v_event.action,
        'outcome', v_event.outcome,
        'severity', v_event.severity,
        'actorUserId', v_event.actor_user_id,
        'actorRole', v_event.actor_role,
        'stateId', v_event.state_id,
        'stateName', v_event.state_name,
        'resourceType', v_event.resource_type,
        'resourceId', v_event.resource_id,
        'occurredAt', v_event.occurred_at,
        'recordedAt', v_recorded_at,
        'source', v_event.audit_source,
        'changedFields', to_jsonb(v_changed_fields),
        'metadata', v_metadata
    );

end;
$$;


-- 3. Restrict RPC access.

revoke all on function
    public.get_audit_event_details(text, uuid)
from public, anon, authenticated, service_role;

grant execute on function
    public.get_audit_event_details(text, uuid)
to authenticated;

commit;