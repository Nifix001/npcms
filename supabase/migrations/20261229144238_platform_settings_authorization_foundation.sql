begin;

-- =====================================================
-- NPCMS PHASE 3.12.1
-- PLATFORM SETTINGS AND AUTHORIZATION FOUNDATION
-- =====================================================


-- =====================================================
-- 1. General settings validation
-- =====================================================

create function private.is_valid_general_platform_settings(
    p_settings jsonb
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

    if p_settings is null
        or jsonb_typeof(p_settings) <> 'object'
        or octet_length(p_settings::text) > 8192
    then

        return false;

    end if;

    -- All required configuration keys must exist.

    if not (
        p_settings ?& array[
            'platformName',
            'platformShortName',
            'organizationName',
            'supportEmail',
            'supportPhone',
            'timezone',
            'locale'
        ]
    )
    then

        return false;

    end if;

    for v_key, v_value in

        select key, value
        from jsonb_each(p_settings)

    loop

        -- Contact information is optional.

        if v_key in (
            'supportEmail',
            'supportPhone'
        )
        and jsonb_typeof(v_value) = 'null'
        then

            continue;

        end if;

        if jsonb_typeof(v_value) <> 'string'
        then

            return false;

        end if;

        v_text := v_value #>> '{}';

        -- Reject control characters.

        if v_text ~ '[[:cntrl:]]'
        then

            return false;

        end if;

        case v_key

            when 'platformName' then

                if char_length(v_text) not between 3 and 150
                    or btrim(v_text) <> v_text
                then
                    return false;
                end if;

            when 'platformShortName' then

                if v_text !~ '^[A-Z0-9]{2,20}$'
                then
                    return false;
                end if;

            when 'organizationName' then

                if char_length(v_text) not between 3 and 150
                    or btrim(v_text) <> v_text
                then
                    return false;
                end if;

            when 'supportEmail' then

                if char_length(v_text) > 254
                    or v_text !~
                        '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
                then
                    return false;
                end if;

            when 'supportPhone' then

                if v_text !~ '^[+][1-9][0-9]{7,14}$'
                then
                    return false;
                end if;

            when 'timezone' then

                if v_text <> 'Africa/Lagos'
                then
                    return false;
                end if;

            when 'locale' then

                if v_text <> 'en-NG'
                then
                    return false;
                end if;

            else

                -- Reject unrecognized configuration keys.

                return false;

        end case;

    end loop;

    return true;

end;
$$;


-- =====================================================
-- 2. Central platform settings table
-- =====================================================

create table private.platform_settings (

    setting_key text primary key,

    setting_value jsonb not null,

    version integer not null
        default 1,

    created_at timestamptz not null
        default clock_timestamp(),

    updated_at timestamptz not null
        default clock_timestamp(),

    updated_by uuid,

    constraint platform_settings_valid_key

        check (
            setting_key ~ '^[a-z][a-z0-9_]{1,63}$'
        ),

    constraint platform_settings_positive_version

        check (version > 0),

    constraint platform_settings_valid_value

        check (

            jsonb_typeof(setting_value) = 'object'

            and octet_length(setting_value::text)
                <= 8192

        ),

    constraint platform_settings_general_validation

        check (

            setting_key <> 'general'

            or private.is_valid_general_platform_settings(
                setting_value
            )

        )

);

alter table private.platform_settings
enable row level security;

revoke all on private.platform_settings

from public, anon, authenticated, service_role;


-- =====================================================
-- 3. Seed initial general settings
-- =====================================================

insert into private.platform_settings (

    setting_key,

    setting_value

)
values (

    'general',

    jsonb_build_object(

        'platformName',
        'National Principal Cup Management System',

        'platformShortName',
        'NPCMS',

        'organizationName',
        'National Principal Cup',

        'supportEmail',
        null,

        'supportPhone',
        null,

        'timezone',
        'Africa/Lagos',

        'locale',
        'en-NG'

    )

)
on conflict (setting_key) do nothing;


-- =====================================================
-- 4. Settings change history
-- =====================================================

create table private.platform_settings_history (

    id uuid primary key
        default gen_random_uuid(),

    request_id uuid not null,

    setting_key text not null,

    previous_value jsonb not null,

    new_value jsonb not null,

    previous_version integer not null,

    new_version integer not null,

    changed_fields text[] not null,

    changed_by uuid not null,

    changed_at timestamptz not null
        default clock_timestamp(),

    constraint platform_settings_history_request_unique

        unique (
            changed_by,
            request_id
        ),

    constraint platform_settings_history_version_unique

        unique (
            setting_key,
            new_version
        ),

    constraint platform_settings_history_version_sequence

        check (

            previous_version > 0

            and new_version = previous_version + 1

        ),

    constraint platform_settings_history_values_differ

        check (
            previous_value <> new_value
        ),

    constraint platform_settings_history_fields_valid

        check (

            cardinality(changed_fields) > 0

            and private.is_valid_audit_changed_fields(
                changed_fields
            )

        ),

    constraint platform_settings_history_general_valid

        check (

            setting_key <> 'general'

            or (

                private.is_valid_general_platform_settings(
                    previous_value
                )

                and private.is_valid_general_platform_settings(
                    new_value
                )

            )

        )

);

create index platform_settings_history_changed_at_idx

on private.platform_settings_history (
    changed_at desc,
    id desc
);

create index platform_settings_history_key_idx

on private.platform_settings_history (
    setting_key,
    new_version desc
);

alter table private.platform_settings_history
enable row level security;

revoke all on private.platform_settings_history

from public, anon, authenticated, service_role;


-- =====================================================
-- 5. Protect settings history from modification
-- =====================================================

create function private.prevent_settings_history_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin

    raise exception
        'Platform settings history is immutable'

        using errcode = '42501';

end;
$$;

create trigger platform_settings_history_immutable

before update or delete

on private.platform_settings_history

for each row

execute function
private.prevent_settings_history_mutation();


create trigger platform_settings_history_no_truncate

before truncate

on private.platform_settings_history

for each statement

execute function
private.prevent_settings_history_mutation();


-- =====================================================
-- 6. Settings authorization helpers
-- =====================================================

create function private.can_view_platform_settings()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select coalesce(

        auth.uid() is not null

        and (

            private.current_admin_role() in (

                'SUPER_ADMIN',

                'NATIONAL_ADMIN',

                'STATE_ADMIN'

            )

        )

        and (

            private.current_admin_role() <> 'STATE_ADMIN'

            or exists (

                select 1

                from public.states s

                where s.id =
                    private.current_admin_state_id()

                and s.is_active = true

            )

        ),

        false

    );
$$;


create function private.can_manage_platform_settings()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select coalesce(

        auth.uid() is not null

        and private.current_admin_role() =
            'SUPER_ADMIN',

        false

    );
$$;


-- =====================================================
-- 7. Retrieve general platform settings
-- =====================================================

create function public.get_general_platform_settings()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare

    v_settings private.platform_settings%rowtype;

begin

    if not private.can_view_platform_settings()
    then

        raise exception
            'Platform settings access denied'

            using errcode = '42501';

    end if;

    select *

    into v_settings

    from private.platform_settings

    where setting_key = 'general';

    if not found
    then

        raise exception
            'General platform settings not found'

            using errcode = 'P0002';

    end if;

    return jsonb_build_object(

        'key',
        v_settings.setting_key,

        'settings',
        v_settings.setting_value,

        'version',
        v_settings.version,

        'updatedAt',
        v_settings.updated_at,

        'canManage',
        private.can_manage_platform_settings()

    );

end;
$$;


-- =====================================================
-- 8. Secure transactional settings update
-- =====================================================

create function public.update_general_platform_settings(

    p_request_id uuid,

    p_expected_version integer,

    p_settings jsonb

)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare

    v_actor_id uuid;

    v_current private.platform_settings%rowtype;

    v_updated private.platform_settings%rowtype;

    v_history private.platform_settings_history%rowtype;

    v_changed_fields text[];

    v_history_id uuid;

begin

    v_actor_id := auth.uid();

    if not private.can_manage_platform_settings()
    then

        raise exception
            'Only super administrators can update platform settings'

            using errcode = '42501';

    end if;

    if p_request_id is null
        or p_expected_version is null
        or p_expected_version < 1
        or not private.is_valid_general_platform_settings(
            p_settings
        )
    then

        raise exception
            'Invalid platform settings request'

            using errcode = '22023';

    end if;

    -- Use the same administrator management lock
    -- as role and account status management.

    perform pg_advisory_xact_lock(

        hashtextextended(
            'npcms:administrator-membership-management',
            0
        )

    );

    -- Recheck authorization after acquiring the lock.

    if not private.can_manage_platform_settings()
    then

        raise exception
            'Platform settings access changed'

            using errcode = '42501';

    end if;

    -- Serialize updates to the general settings record.

    select *

    into v_current

    from private.platform_settings

    where setting_key = 'general'

    for update;

    if not found
    then

        raise exception
            'General platform settings not found'

            using errcode = 'P0002';

    end if;

    -- Handle retries of previously completed requests.

    select *

    into v_history

    from private.platform_settings_history

    where changed_by = v_actor_id

    and request_id = p_request_id;

    if found
    then

        if v_history.setting_key <> 'general'

            or v_history.previous_version <>
                p_expected_version

            or v_history.new_value <>
                p_settings

        then

            raise exception
                'Settings request identifier conflict'

                using errcode = '23505';

        end if;

        return jsonb_build_object(

            'key',
            v_current.setting_key,

            'settings',
            v_current.setting_value,

            'version',
            v_current.version,

            'updatedAt',
            v_current.updated_at,

            'canManage',
            true,

            'changed',
            true,

            'reused',
            true,

            'appliedVersion',
            v_history.new_version,

            'historyId',
            v_history.id

        );

    end if;

    -- Reject updates from outdated forms.

    if v_current.version <> p_expected_version
    then

        raise exception
            'Platform settings changed. Refresh before updating.'

            using errcode = '55000';

    end if;

    -- No-op requests do not create audit events.

    if v_current.setting_value = p_settings
    then

        return jsonb_build_object(

            'key',
            v_current.setting_key,

            'settings',
            v_current.setting_value,

            'version',
            v_current.version,

            'updatedAt',
            v_current.updated_at,

            'canManage',
            true,

            'changed',
            false,

            'reused',
            false,

            'appliedVersion',
            v_current.version,

            'historyId',
            null

        );

    end if;

    -- Map JSON configuration keys to approved
    -- snake_case audit field names.

    select coalesce(

        array_agg(
            mapping.field_name
            order by mapping.field_name
        ),

        '{}'::text[]

    )

    into v_changed_fields

    from (

        values

            ('platformName', 'platform_name'),

            ('platformShortName', 'platform_short_name'),

            ('organizationName', 'organization_name'),

            ('supportEmail', 'support_email'),

            ('supportPhone', 'support_phone'),

            ('timezone', 'timezone'),

            ('locale', 'locale')

    ) as mapping(json_key, field_name)

    where (

        v_current.setting_value -> mapping.json_key

    ) is distinct from (

        p_settings -> mapping.json_key

    );

    if cardinality(v_changed_fields) = 0
    then

        raise exception
            'No valid settings changes detected'

            using errcode = '22023';

    end if;

    -- Update the current configuration.

    update private.platform_settings

    set

        setting_value = p_settings,

        version = version + 1,

        updated_at = clock_timestamp(),

        updated_by = v_actor_id

    where setting_key = 'general'

    returning *

    into v_updated;

    -- Record complete configuration history.

    insert into private.platform_settings_history (

        request_id,

        setting_key,

        previous_value,

        new_value,

        previous_version,

        new_version,

        changed_fields,

        changed_by

    )

    values (

        p_request_id,

        'general',

        v_current.setting_value,

        v_updated.setting_value,

        v_current.version,

        v_updated.version,

        v_changed_fields,

        v_actor_id

    )

    returning id

    into v_history_id;

    -- Reuse the centralized audit infrastructure.
    -- Only field names and versions enter audit metadata.

    perform private.record_current_admin_audit_event(

        v_history_id,

        p_request_id,

        'SETTINGS'::public.audit_module,

        'PLATFORM_SETTINGS_UPDATED',

        'WARNING'::public.audit_severity,

        null::uuid,

        'platform_settings',

        v_history_id,

        v_changed_fields,

        jsonb_build_object(

            'previousVersion',
            v_current.version,

            'newVersion',
            v_updated.version

        )

    );

    return jsonb_build_object(

        'key',
        v_updated.setting_key,

        'settings',
        v_updated.setting_value,

        'version',
        v_updated.version,

        'updatedAt',
        v_updated.updated_at,

        'canManage',
        true,

        'changed',
        true,

        'reused',
        false,

        'appliedVersion',
        v_updated.version,

        'historyId',
        v_history_id

    );

end;
$$;


-- =====================================================
-- 9. Restrict private function permissions
-- =====================================================

revoke all on function
private.is_valid_general_platform_settings(jsonb)

from public, anon, authenticated, service_role;


revoke all on function
private.prevent_settings_history_mutation()

from public, anon, authenticated, service_role;


revoke all on function
private.can_view_platform_settings()

from public, anon, authenticated, service_role;


revoke all on function
private.can_manage_platform_settings()

from public, anon, authenticated, service_role;


-- =====================================================
-- 10. Restrict public RPC permissions
-- =====================================================

revoke all on function
public.get_general_platform_settings()

from public, anon, authenticated, service_role;


grant execute on function
public.get_general_platform_settings()

to authenticated;


revoke all on function
public.update_general_platform_settings(
    uuid,
    integer,
    jsonb
)

from public, anon, authenticated, service_role;


grant execute on function
public.update_general_platform_settings(
    uuid,
    integer,
    jsonb
)

to authenticated;


commit;