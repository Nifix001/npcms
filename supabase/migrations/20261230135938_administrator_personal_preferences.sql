begin;

-- =====================================================
-- NPCMS PHASE 3.12.6
-- Administrator personal preferences
-- =====================================================

create table private.administrator_preferences (
    user_id uuid primary key
        references auth.users(id)
        on delete cascade,

    theme text not null default 'system',

    sidebar_collapsed boolean not null default false,

    table_page_size integer not null default 20,

    version integer not null default 1,

    created_at timestamptz not null default now(),

    updated_at timestamptz not null default now(),

    constraint administrator_preferences_theme_valid
        check (theme in ('light', 'dark', 'system')),

    constraint administrator_preferences_page_size_valid
        check (table_page_size in (10, 20, 50, 100)),

    constraint administrator_preferences_version_valid
        check (version > 0)
);


alter table private.administrator_preferences
enable row level security;


revoke all on table
private.administrator_preferences
from public, anon, authenticated, service_role;


-- =====================================================
-- Immutable preference change history
-- =====================================================

create table private.administrator_preferences_history (
    id uuid primary key default gen_random_uuid(),

    request_id uuid not null,

    user_id uuid not null,

    previous_value jsonb not null,

    new_value jsonb not null,

    previous_version integer not null,

    new_version integer not null,

    changed_fields text[] not null,

    changed_at timestamptz not null default now(),

    constraint administrator_preferences_history_request_unique
        unique (user_id, request_id),

    constraint administrator_preferences_history_version_unique
        unique (user_id, new_version),

    constraint administrator_preferences_history_version_valid
        check (
            previous_version > 0
            and new_version = previous_version + 1
        ),

    constraint administrator_preferences_history_values_differ
        check (previous_value <> new_value),

    constraint administrator_preferences_history_fields_valid
        check (
            cardinality(changed_fields) > 0
            and private.is_valid_audit_changed_fields(
                changed_fields
            )
        )
);


alter table private.administrator_preferences_history
enable row level security;


revoke all on table
private.administrator_preferences_history
from public, anon, authenticated, service_role;


create function private.prevent_preferences_history_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    raise exception
        'Administrator preference history is immutable'
        using errcode = '42501';
end;
$$;


create trigger administrator_preferences_history_immutable
before update or delete or truncate
on private.administrator_preferences_history
for each statement
execute function
private.prevent_preferences_history_mutation();


-- =====================================================
-- Audit event definition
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
values (
    'ADMINISTRATOR_PREFERENCES_UPDATED',
    'PROFILE'::public.audit_module,
    'administrator',
    false,
    true,
    false,
    array['SUCCESS'::public.audit_outcome],
    'INFO'::public.audit_severity,
    true
);


-- =====================================================
-- Retrieve current administrator preferences
-- =====================================================

create function public.get_my_administrator_preferences()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_actor uuid := auth.uid();

    v_record private.administrator_preferences%rowtype;
begin
    if not private.can_view_platform_settings() then
        raise exception 'Administrator access denied'
            using errcode = '42501';
    end if;

    select *
    into v_record
    from private.administrator_preferences
    where user_id = v_actor;

    -- New administrators receive defaults without
    -- requiring a database write during page loading.

    if not found then
        return jsonb_build_object(
            'userId', v_actor,
            'theme', 'system',
            'sidebarCollapsed', false,
            'tablePageSize', 20,
            'version', 1,
            'updatedAt', null
        );
    end if;

    return jsonb_build_object(
        'userId', v_record.user_id,
        'theme', v_record.theme,
        'sidebarCollapsed', v_record.sidebar_collapsed,
        'tablePageSize', v_record.table_page_size,
        'version', v_record.version,
        'updatedAt', v_record.updated_at
    );
end;
$$;


-- =====================================================
-- Update current administrator preferences
-- =====================================================

create function public.update_my_administrator_preferences(
    p_request_id uuid,
    p_expected_version integer,
    p_theme text,
    p_sidebar_collapsed boolean,
    p_table_page_size integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_actor uuid := auth.uid();

    v_current private.administrator_preferences%rowtype;

    v_history
        private.administrator_preferences_history%rowtype;

    v_previous jsonb;

    v_new jsonb;

    v_changed_fields text[] := array[]::text[];

    v_history_id uuid;
begin
    if not private.can_view_platform_settings() then
        raise exception 'Administrator access denied'
            using errcode = '42501';
    end if;

    if p_request_id is null
        or p_expected_version is null
        or p_expected_version < 1
        or p_theme is null
        or p_theme not in ('light', 'dark', 'system')
        or p_sidebar_collapsed is null
        or p_table_page_size is null
        or p_table_page_size not in (10, 20, 50, 100)
    then
        raise exception 'Invalid administrator preferences'
            using errcode = '22023';
    end if;

    -- Coordinate with administrator membership changes.

    perform pg_advisory_xact_lock(
        hashtextextended(
            'npcms:administrator-membership-management',
            0
        )
    );

    if not private.can_view_platform_settings() then
        raise exception 'Administrator access changed'
            using errcode = '42501';
    end if;

    v_new := jsonb_build_object(
        'theme', p_theme,
        'sidebarCollapsed', p_sidebar_collapsed,
        'tablePageSize', p_table_page_size
    );

    -- Idempotent request handling.

    select *
    into v_history
    from private.administrator_preferences_history
    where user_id = v_actor
        and request_id = p_request_id;

    if found then
        if v_history.previous_version <> p_expected_version
            or v_history.new_value <> v_new
        then
            raise exception 'Preference request conflict'
                using errcode = '23505';
        end if;

        return public.get_my_administrator_preferences();
    end if;

    -- Create the default row on the first update.

    insert into private.administrator_preferences (
        user_id
    )
    values (
        v_actor
    )
    on conflict (user_id) do nothing;

    select *
    into strict v_current
    from private.administrator_preferences
    where user_id = v_actor
    for update;

    if v_current.version <> p_expected_version then
        raise exception 'Administrator preferences changed'
            using errcode = '55000';
    end if;

    v_previous := jsonb_build_object(
        'theme', v_current.theme,
        'sidebarCollapsed', v_current.sidebar_collapsed,
        'tablePageSize', v_current.table_page_size
    );

    -- Do not generate unnecessary history.

    if v_previous = v_new then
        return public.get_my_administrator_preferences();
    end if;

    if v_current.theme is distinct from p_theme then
        v_changed_fields := array_append(
            v_changed_fields,
            'theme'
        );
    end if;

    if v_current.sidebar_collapsed
        is distinct from p_sidebar_collapsed
    then
        v_changed_fields := array_append(
            v_changed_fields,
            'sidebar_collapsed'
        );
    end if;

    if v_current.table_page_size
        is distinct from p_table_page_size
    then
        v_changed_fields := array_append(
            v_changed_fields,
            'table_page_size'
        );
    end if;

    update private.administrator_preferences
    set
        theme = p_theme,

        sidebar_collapsed = p_sidebar_collapsed,

        table_page_size = p_table_page_size,

        version = version + 1,

        updated_at = clock_timestamp()
    where user_id = v_actor;

    insert into private.administrator_preferences_history (
        request_id,
        user_id,
        previous_value,
        new_value,
        previous_version,
        new_version,
        changed_fields
    )
    values (
        p_request_id,
        v_actor,
        v_previous,
        v_new,
        v_current.version,
        v_current.version + 1,
        v_changed_fields
    )
    returning id into v_history_id;

    perform private.record_current_admin_audit_event(
        v_history_id,
        p_request_id,
        'PROFILE'::public.audit_module,
        'ADMINISTRATOR_PREFERENCES_UPDATED',
        'INFO'::public.audit_severity,
        private.current_admin_state_id(),
        'administrator',
        v_actor,
        v_changed_fields,
        jsonb_build_object(
            'previousVersion', v_current.version,
            'newVersion', v_current.version + 1
        )
    );

    return public.get_my_administrator_preferences();
end;
$$;


-- =====================================================
-- Function permissions
-- =====================================================

revoke all on function
private.prevent_preferences_history_mutation()
from public, anon, authenticated, service_role;


revoke all on function
public.get_my_administrator_preferences()
from public, anon, authenticated, service_role;


grant execute on function
public.get_my_administrator_preferences()
to authenticated;


revoke all on function
public.update_my_administrator_preferences(
    uuid,
    integer,
    text,
    boolean,
    integer
)
from public, anon, authenticated, service_role;


grant execute on function
public.update_my_administrator_preferences(
    uuid,
    integer,
    text,
    boolean,
    integer
)
to authenticated;

commit;