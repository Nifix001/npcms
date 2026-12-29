begin;

-- =====================================================
-- NPCMS PHASE 3.11.6
-- ADMINISTRATOR AND AUTHENTICATION AUDIT INTEGRATION
-- =====================================================


-- =====================================================
-- 1. Register administrator activity definitions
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
    'ADMIN_INVITATION_CREATED',
    'ADMINISTRATORS',
    'administrator_invitation',
    false, true, false,
    '{SUCCESS}', 'INFO', true
),
(
    'ADMIN_INVITATION_STATUS_CHANGED',
    'ADMINISTRATORS',
    'administrator_invitation',
    false, true, false,
    '{SUCCESS}', 'INFO', true
),
(
    'ADMIN_ACCOUNT_CREATED',
    'ADMINISTRATORS',
    'administrator',
    false, true, false,
    '{SUCCESS}', 'INFO', true
),
(
    'ADMIN_ROLE_CHANGED',
    'ADMINISTRATORS',
    'administrator',
    false, true, false,
    '{SUCCESS}', 'WARNING', true
),
(
    'ADMIN_STATE_REASSIGNED',
    'ADMINISTRATORS',
    'administrator',
    false, true, false,
    '{SUCCESS}', 'WARNING', true
),
(
    'ADMIN_ACCOUNT_ACTIVATED',
    'ADMINISTRATORS',
    'administrator',
    false, true, false,
    '{SUCCESS}', 'WARNING', true
),
(
    'ADMIN_ACCOUNT_DEACTIVATED',
    'ADMINISTRATORS',
    'administrator',
    false, true, false,
    '{SUCCESS}', 'WARNING', true
),
(
    'ADMIN_PROFILE_UPDATED',
    'PROFILE',
    'administrator',
    false, true, false,
    '{SUCCESS}', 'INFO', true
)
on conflict (action) do nothing;


-- =====================================================
-- 2. Normalize existing administrator activity
-- =====================================================

create view private.administrator_audit_history
as
select

    activity.id,

    activity.id as event_id,

    null::uuid as request_id,

    case
        when activity.activity_type::text =
            'PROFILE_UPDATED'
        then 'PROFILE'::public.audit_module
        else 'ADMINISTRATORS'::public.audit_module
    end as module,

    case activity.activity_type::text

        when 'INVITATION_CREATED'
            then 'ADMIN_INVITATION_CREATED'

        when 'INVITATION_STATUS_CHANGED'
            then 'ADMIN_INVITATION_STATUS_CHANGED'

        when 'ACCOUNT_CREATED'
            then 'ADMIN_ACCOUNT_CREATED'

        when 'ROLE_CHANGED'
            then 'ADMIN_ROLE_CHANGED'

        when 'STATE_REASSIGNED'
            then 'ADMIN_STATE_REASSIGNED'

        when 'ACCOUNT_ACTIVATED'
            then 'ADMIN_ACCOUNT_ACTIVATED'

        when 'ACCOUNT_DEACTIVATED'
            then 'ADMIN_ACCOUNT_DEACTIVATED'

        when 'PROFILE_UPDATED'
            then 'ADMIN_PROFILE_UPDATED'

    end as action,

    'SUCCESS'::public.audit_outcome as outcome,

    case

        when activity.activity_type::text in (
            'ROLE_CHANGED',
            'STATE_REASSIGNED',
            'ACCOUNT_ACTIVATED',
            'ACCOUNT_DEACTIVATED'
        )
        then 'WARNING'::public.audit_severity

        else 'INFO'::public.audit_severity

    end as severity,

    activity.actor_user_id,

    activity.actor_role,

    -- The original activity history does not
    -- preserve the actor's historical state.
    -- Do not infer it from the current membership.

    null::uuid as actor_state_id,

    activity.target_state_id as state_id,

    case
        when activity.activity_type::text in (
            'INVITATION_CREATED',
            'INVITATION_STATUS_CHANGED'
        )
        then 'administrator_invitation'
        else 'administrator'
    end as resource_type,

    case
        when activity.activity_type::text in (
            'INVITATION_CREATED',
            'INVITATION_STATUS_CHANGED'
        )
        then activity.source_record_id
        else activity.target_user_id
    end as resource_id,

    case activity.activity_type::text

        when 'ROLE_CHANGED'
            then array['role']::text[]

        when 'STATE_REASSIGNED'
            then array['state_id']::text[]

        when 'ACCOUNT_ACTIVATED'
            then array['is_active']::text[]

        when 'ACCOUNT_DEACTIVATED'
            then array['is_active']::text[]

        when 'PROFILE_UPDATED'
            then array['full_name']::text[]

        else '{}'::text[]

    end as changed_fields,

    case

        when activity.activity_type::text =
            'STATE_REASSIGNED'

        then jsonb_build_object(
            'previousStateId',
            activity.previous_target_state_id,
            'newStateId',
            activity.target_state_id
        )

        else '{}'::jsonb

    end as metadata,

    activity.created_at as occurred_at,

    activity.created_at as recorded_at,

    -- Additional historical authorization fields.
    -- These must not be discarded during retrieval.

    activity.target_user_id,

    activity.target_role,

    activity.previous_target_role,

    activity.previous_target_state_id,

    activity.source_table,

    activity.source_record_id,

    'ADMINISTRATOR_ACTIVITY'::text as audit_source

from public.administrator_activity_logs activity

where activity.activity_type::text in (
    'INVITATION_CREATED',
    'INVITATION_STATUS_CHANGED',
    'ACCOUNT_CREATED',
    'ROLE_CHANGED',
    'STATE_REASSIGNED',
    'ACCOUNT_ACTIVATED',
    'ACCOUNT_DEACTIVATED',
    'PROFILE_UPDATED'
);


-- =====================================================
-- 3. Administrator history visibility rules
-- =====================================================

create function private.can_view_normalized_admin_audit(
    p_target_user_id uuid,
    p_target_role public.admin_role,
    p_previous_target_role public.admin_role
)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare

    v_actor_id uuid;

    v_actor_role public.admin_role;

begin

    v_actor_id := auth.uid();

    if v_actor_id is null then
        return false;
    end if;

    v_actor_role := private.current_admin_role();

    if v_actor_role is null then
        return false;
    end if;

    -- Super administrators can inspect all
    -- administrator management history.

    if v_actor_role = 'SUPER_ADMIN' then
        return true;
    end if;

    -- Administrators may inspect activity
    -- targeting their own account.

    if p_target_user_id = v_actor_id then
        return true;
    end if;

    -- National administrators may inspect
    -- state administrator management activity.
    --
    -- Historical national and super administrator
    -- role transitions remain restricted.

    if v_actor_role = 'NATIONAL_ADMIN' then

        return coalesce(
            p_target_role = 'STATE_ADMIN'
            and (
                p_previous_target_role is null
                or p_previous_target_role = 'STATE_ADMIN'
            ),
            false
        );

    end if;

    -- State administrators cannot inspect
    -- another administrator's account history.

    return false;

end;
$$;


-- =====================================================
-- 4. Normalize visible administrator audit history
-- =====================================================

create view private.visible_administrator_audit_history
as
select history.*
from private.administrator_audit_history history
where private.can_view_normalized_admin_audit(
    history.target_user_id,
    history.target_role,
    history.previous_target_role
);


-- =====================================================
-- 5. Authentication activity normalization
-- =====================================================
--
-- Supabase Auth records its own authentication
-- events independently of application transactions.
--
-- Expose only a small allowlist of fields.
-- Do not expose the original authentication payload.
-- =====================================================

create view private.authentication_audit_history
as
select

    entry.id,

    entry.created_at as occurred_at,

    case entry.payload ->> 'action'

        when 'login'
            then 'AUTH_LOGIN'

        when 'logout'
            then 'AUTH_LOGOUT'

        when 'user_recovery_requested'
            then 'AUTH_RECOVERY_REQUESTED'

        when 'user_modified'
            then 'AUTH_USER_MODIFIED'

        when 'user_invited'
            then 'AUTH_USER_INVITED'

        else 'AUTH_OTHER'

    end as action,

    case

        when entry.payload ->> 'actor_id' ~*
            '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'

        then (entry.payload ->> 'actor_id')::uuid

        else null::uuid

    end as actor_user_id,

    'SUPABASE_AUTH'::text as audit_source

from auth.audit_log_entries entry

where entry.payload ->> 'action' in (
    'login',
    'logout',
    'user_recovery_requested',
    'user_modified',
    'user_invited'
);


-- =====================================================
-- 6. Restrict authentication history visibility
-- =====================================================

create view private.visible_authentication_audit_history
as
select history.*
from private.authentication_audit_history history
where private.current_admin_role() is not null
and (
    private.current_admin_role() = 'SUPER_ADMIN'
    or history.actor_user_id = auth.uid()
);


-- =====================================================
-- 7. Restrict direct access
-- =====================================================

revoke all on private.administrator_audit_history
from public, anon, authenticated, service_role;

revoke all on private.visible_administrator_audit_history
from public, anon, authenticated, service_role;

revoke all on private.authentication_audit_history
from public, anon, authenticated, service_role;

revoke all on private.visible_authentication_audit_history
from public, anon, authenticated, service_role;

revoke all on function
    private.can_view_normalized_admin_audit(
        uuid,
        public.admin_role,
        public.admin_role
    )
from public, anon, authenticated, service_role;


commit;