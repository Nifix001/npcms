begin;

-- Private storage for official platform assets.

insert into storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
values (
    'platform-assets',
    'platform-assets',
    false,
    5242880,
    array['image/png', 'application/pdf']
);

-- Asset reference validation.

create function private.is_valid_branding_assets(
    p_value jsonb
)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
    v_key text;
    v_value jsonb;
    v_path text;
begin
    if p_value is null
        or jsonb_typeof(p_value) <> 'object'
        or not (
            p_value ?& array[
                'logoPath',
                'registrationFormPath'
            ]
        )
    then
        return false;
    end if;

    for v_key, v_value in
        select key, value
        from jsonb_each(p_value)
    loop
        if v_key not in (
            'logoPath',
            'registrationFormPath'
        ) then
            return false;
        end if;

        if v_value = 'null'::jsonb then
            continue;
        end if;

        if jsonb_typeof(v_value) <> 'string' then
            return false;
        end if;

        v_path := v_value #>> '{}';

        if v_key = 'logoPath'
            and v_path !~ '^logos/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$'
        then
            return false;
        end if;

        if v_key = 'registrationFormPath'
            and v_path !~ '^registration-forms/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$'
        then
            return false;
        end if;
    end loop;

    return true;
end;
$$;


alter table private.platform_settings
add constraint platform_settings_assets_valid
check (
    setting_key <> 'branding_assets'
    or private.is_valid_branding_assets(
        setting_value
    )
);


alter table private.platform_settings_history
add constraint platform_settings_history_assets_valid
check (
    setting_key <> 'branding_assets'
    or (
        private.is_valid_branding_assets(previous_value)
        and private.is_valid_branding_assets(new_value)
    )
);


insert into private.platform_settings (
    setting_key,
    setting_value
)
values (
    'branding_assets',
    jsonb_build_object(
        'logoPath', null,
        'registrationFormPath', null
    )
);


-- Prevent direct client writes to the asset bucket.
-- Uploads will pass through validated server services.

create policy platform_assets_deny_client_insert
on storage.objects
as restrictive
for insert
to anon, authenticated
with check (
    bucket_id <> 'platform-assets'
);


create policy platform_assets_deny_client_update
on storage.objects
as restrictive
for update
to anon, authenticated
using (
    bucket_id <> 'platform-assets'
)
with check (
    bucket_id <> 'platform-assets'
);


create policy platform_assets_deny_client_delete
on storage.objects
as restrictive
for delete
to anon, authenticated
using (
    bucket_id <> 'platform-assets'
);


-- Only active administrators can read current assets.

create function private.can_read_platform_asset(
    p_path text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select
        private.can_view_platform_settings()
        and exists (
            select 1
            from private.platform_settings s
            where s.setting_key = 'branding_assets'
            and (
                s.setting_value ->> 'logoPath' = p_path
                or
                s.setting_value ->> 'registrationFormPath' = p_path
            )
        );
$$;


create policy platform_assets_read_current
on storage.objects
for select
to authenticated
using (
    bucket_id = 'platform-assets'
    and private.can_read_platform_asset(name)
);


create policy platform_assets_restrict_read
on storage.objects
as restrictive
for select
to anon, authenticated
using (
    bucket_id <> 'platform-assets'
    or private.can_read_platform_asset(name)
);


-- Retrieve current asset references.

create function public.get_branding_assets()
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
        raise exception 'Asset access denied'
            using errcode = '42501';
    end if;

    select *
    into strict v_record
    from private.platform_settings
    where setting_key = 'branding_assets';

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


-- Publish an uploaded asset using optimistic concurrency.

create function public.publish_branding_asset(
    p_request_id uuid,
    p_expected_version integer,
    p_asset_type text,
    p_object_path text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_actor uuid := auth.uid();
    v_current private.platform_settings%rowtype;
    v_history private.platform_settings_history%rowtype;
    v_new_value jsonb;
    v_json_key text;
    v_field text;
    v_mime_type text;
    v_max_size bigint;
    v_history_id uuid;
begin
    if not private.can_manage_platform_settings() then
        raise exception 'Asset publication denied'
            using errcode = '42501';
    end if;

    if p_request_id is null
        or p_expected_version is null
        or p_expected_version < 1
        or p_object_path is null
    then
        raise exception 'Invalid asset request'
            using errcode = '22023';
    end if;

    case p_asset_type
        when 'LOGO' then
            v_json_key := 'logoPath';
            v_field := 'logo_path';
            v_mime_type := 'image/png';
            v_max_size := 1048576;

        when 'REGISTRATION_FORM' then
            v_json_key := 'registrationFormPath';
            v_field := 'registration_form_path';
            v_mime_type := 'application/pdf';
            v_max_size := 5242880;

        else
            raise exception 'Invalid asset type'
                using errcode = '22023';
    end case;

    perform pg_advisory_xact_lock(
        hashtextextended(
            'npcms:administrator-membership-management',
            0
        )
    );

    if not private.can_manage_platform_settings() then
        raise exception 'Administrator access changed'
            using errcode = '42501';
    end if;

    select *
    into strict v_current
    from private.platform_settings
    where setting_key = 'branding_assets'
    for update;

    select *
    into v_history
    from private.platform_settings_history
    where changed_by = v_actor
        and request_id = p_request_id;

    if found then
        if v_history.setting_key <> 'branding_assets'
            or v_history.previous_version <> p_expected_version
            or v_history.changed_fields <> array[v_field]
            or (
                v_history.new_value ->> v_json_key
            ) is distinct from p_object_path
        then
            raise exception 'Request identifier conflict'
                using errcode = '23505';
        end if;

        return public.get_branding_assets();
    end if;

    if v_current.version <> p_expected_version then
        raise exception 'Asset configuration changed'
            using errcode = '55000';
    end if;

    v_new_value := jsonb_set(
        v_current.setting_value,
        array[v_json_key],
        to_jsonb(p_object_path)
    );

    if not private.is_valid_branding_assets(v_new_value) then
        raise exception 'Invalid asset reference'
            using errcode = '22023';
    end if;

    if not exists (
        select 1
        from storage.objects o
        where o.bucket_id = 'platform-assets'
            and o.name = p_object_path
            and o.metadata ->> 'mimetype' = v_mime_type
            and case
                when o.metadata ->> 'size' ~ '^[0-9]{1,10}$'
                then (o.metadata ->> 'size')::bigint
                    between 1 and v_max_size
                else false
            end
    ) then
        raise exception 'Uploaded asset is unavailable'
            using errcode = '22023';
    end if;

    if v_new_value = v_current.setting_value then
        return public.get_branding_assets();
    end if;

    update private.platform_settings
    set
        setting_value = v_new_value,
        version = version + 1,
        updated_at = clock_timestamp(),
        updated_by = v_actor
    where setting_key = 'branding_assets';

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
        'branding_assets',
        v_current.setting_value,
        v_new_value,
        v_current.version,
        v_current.version + 1,
        array[v_field],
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
        array[v_field],
        jsonb_build_object(
            'previousVersion', v_current.version,
            'newVersion', v_current.version + 1
        )
    );

    return public.get_branding_assets();
end;
$$;


revoke all on function
private.is_valid_branding_assets(jsonb)
from public, anon, authenticated, service_role;


revoke all on function
private.can_read_platform_asset(text)
from public, anon, authenticated, service_role;

grant execute on function
private.can_read_platform_asset(text)
to authenticated, anon;


revoke all on function
public.get_branding_assets()
from public, anon, authenticated, service_role;

grant execute on function
public.get_branding_assets()
to authenticated;


revoke all on function
public.publish_branding_asset(uuid, integer, text, text)
from public, anon, authenticated, service_role;

grant execute on function
public.publish_branding_asset(uuid, integer, text, text)
to authenticated;

commit;