begin;

-- NPCMS Phase 3.12.5
-- Platform branding and ID card presentation.

create function private.is_valid_branding_settings(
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
        or octet_length(p_settings::text) > 4096
    then
        return false;
    end if;

    if not (
        p_settings ?& array[
            'primaryColor',
            'secondaryColor',
            'cardHeading',
            'cardFooter'
        ]
    ) then
        return false;
    end if;

    for v_key, v_value in
        select key, value
        from jsonb_each(p_settings)
    loop
        if jsonb_typeof(v_value) <> 'string' then
            return false;
        end if;

        v_text := v_value #>> '{}';

        case v_key
            when 'primaryColor', 'secondaryColor' then

                -- Restrict colours to dark RGB values
                -- for readable white card text.

                if v_text !~ '^#[0-7][0-9A-F][0-7][0-9A-F][0-7][0-9A-F]$'
                then
                    return false;
                end if;

            when 'cardHeading' then

                if char_length(v_text) not between 3 and 28
                    or btrim(v_text) <> v_text
                    or v_text !~ '^[A-Z0-9 .&-]+$'
                then
                    return false;
                end if;

            when 'cardFooter' then

                if char_length(v_text) not between 3 and 50
                    or btrim(v_text) <> v_text
                    or v_text !~ '^[A-Z0-9 .&-]+$'
                then
                    return false;
                end if;

            else
                return false;
        end case;
    end loop;

    return true;
end;
$$;


-- Validate branding configuration at database level.

alter table private.platform_settings
add constraint platform_settings_branding_validation
check (
    setting_key <> 'branding'
    or private.is_valid_branding_settings(
        setting_value
    )
);


alter table private.platform_settings_history
add constraint platform_settings_history_branding_valid
check (
    setting_key <> 'branding'
    or (
        private.is_valid_branding_settings(previous_value)
        and private.is_valid_branding_settings(new_value)
    )
);


-- Preserve the existing card appearance by default.

insert into private.platform_settings (
    setting_key,
    setting_value
)
values (
    'branding',
    jsonb_build_object(
        'primaryColor', '#14532D',
        'secondaryColor', '#166534',
        'cardHeading', 'NATIONAL PRINCIPAL CUP',
        'cardFooter',
        'NATIONAL PRINCIPAL CUP MANAGEMENT SYSTEM'
    )
);


-- Retrieve branding configuration.

create function public.get_branding_settings()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_record private.platform_settings%rowtype;
begin
    if not private.can_view_platform_settings() then
        raise exception 'Branding settings access denied'
            using errcode = '42501';
    end if;

    select *
    into strict v_record
    from private.platform_settings
    where setting_key = 'branding';

    return jsonb_build_object(
        'key', v_record.setting_key,
        'settings', v_record.setting_value,
        'version', v_record.version,
        'updatedAt', v_record.updated_at,
        'canManage',
        private.can_manage_platform_settings()
    );
end;
$$;


-- Secure, versioned configuration updates.

create function public.update_branding_settings(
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
    v_actor uuid;
    v_current private.platform_settings%rowtype;
    v_history private.platform_settings_history%rowtype;
    v_fields text[];
    v_history_id uuid;
begin
    v_actor := auth.uid();

    if not private.can_manage_platform_settings() then
        raise exception 'Branding update denied'
            using errcode = '42501';
    end if;

    if p_request_id is null
        or p_expected_version is null
        or p_expected_version < 1
        or not private.is_valid_branding_settings(p_settings)
    then
        raise exception 'Invalid branding configuration'
            using errcode = '22023';
    end if;

    perform pg_advisory_xact_lock(
        hashtextextended(
            'npcms:administrator-membership-management',
            0
        )
    );

    if not private.can_manage_platform_settings() then
        raise exception 'Branding access changed'
            using errcode = '42501';
    end if;

    select *
    into strict v_current
    from private.platform_settings
    where setting_key = 'branding'
    for update;

    select *
    into v_history
    from private.platform_settings_history
    where changed_by = v_actor
        and request_id = p_request_id;

    if found then
        if v_history.setting_key <> 'branding'
            or v_history.previous_version <> p_expected_version
            or v_history.new_value <> p_settings
        then
            raise exception 'Request identifier conflict'
                using errcode = '23505';
        end if;

        return public.get_branding_settings();
    end if;

    if v_current.version <> p_expected_version then
        raise exception 'Branding settings changed'
            using errcode = '55000';
    end if;

    if v_current.setting_value = p_settings then
        return public.get_branding_settings();
    end if;

    select array_agg(
        mapping.field_name
        order by mapping.field_name
    )
    into v_fields
    from (
        values
            ('primaryColor', 'primary_color'),
            ('secondaryColor', 'secondary_color'),
            ('cardHeading', 'card_heading'),
            ('cardFooter', 'card_footer')
    ) as mapping(json_key, field_name)
    where
        (v_current.setting_value -> mapping.json_key)
        is distinct from
        (p_settings -> mapping.json_key);

    update private.platform_settings
    set
        setting_value = p_settings,
        version = version + 1,
        updated_at = clock_timestamp(),
        updated_by = v_actor
    where setting_key = 'branding';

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
        'branding',
        v_current.setting_value,
        p_settings,
        v_current.version,
        v_current.version + 1,
        v_fields,
        v_actor
    )
    returning id into v_history_id;

    perform private.record_current_admin_audit_event(
        v_history_id,
        p_request_id,
        'SETTINGS'::public.audit_module,
        'PLATFORM_SETTINGS_UPDATED',
        'WARNING'::public.audit_severity,
        null::uuid,
        'platform_settings',
        v_history_id,
        v_fields,
        jsonb_build_object(
            'previousVersion', v_current.version,
            'newVersion', v_current.version + 1
        )
    );

    return public.get_branding_settings();
end;
$$;


-- Restrict function permissions.

revoke all on function
private.is_valid_branding_settings(jsonb)
from public, anon, authenticated, service_role;

revoke all on function
public.get_branding_settings()
from public, anon, authenticated, service_role;

grant execute on function
public.get_branding_settings()
to authenticated;

revoke all on function
public.update_branding_settings(uuid, integer, jsonb)
from public, anon, authenticated, service_role;

grant execute on function
public.update_branding_settings(uuid, integer, jsonb)
to authenticated;

commit;