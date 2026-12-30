begin;

-- =====================================================
-- NPCMS PHASE 3.12.7
-- Centralized settings history
-- =====================================================

create index if not exists
platform_settings_history_changed_at_idx
on private.platform_settings_history (
    changed_at desc,
    id desc
);

create index if not exists
edition_eligibility_history_changed_at_idx
on private.edition_eligibility_history (
    changed_at desc,
    id desc
);

create index if not exists
administrator_preferences_history_user_date_idx
on private.administrator_preferences_history (
    user_id,
    changed_at desc,
    id desc
);


-- =====================================================
-- Secure settings history retrieval
-- =====================================================

create function public.get_settings_change_history(
    p_category text default 'ALL',
    p_page integer default 1,
    p_page_size integer default 20
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_actor uuid := auth.uid();

    v_can_manage boolean;

    v_result jsonb;
begin
    if not private.can_view_platform_settings() then
        raise exception 'Settings history access denied'
            using errcode = '42501';
    end if;

    v_can_manage :=
        private.can_manage_platform_settings();

    if p_category is null
        or p_category not in (
            'ALL',
            'GENERAL',
            'BRANDING',
            'BRANDING_ASSETS',
            'ELIGIBILITY',
            'CHAMPIONSHIP',
            'PREFERENCES'
        )
        or p_page is null
        or p_page not between 1 and 10000
        or p_page_size is null
        or p_page_size not in (10, 20, 50, 100)
    then
        raise exception 'Invalid history filters'
            using errcode = '22023';
    end if;

    if not v_can_manage
        and p_category not in (
            'ALL',
            'PREFERENCES'
        )
    then
        raise exception 'Global settings history access denied'
            using errcode = '42501';
    end if;

    with history_records as (

        -- Global platform settings.

        select
            h.id,

            case h.setting_key
                when 'general' then 'GENERAL'
                when 'branding' then 'BRANDING'
                when 'branding_assets' then 'BRANDING_ASSETS'
            end as category,

            'PLATFORM_SETTINGS_UPDATED'::text as action,

            h.changed_by as actor_id,

            null::uuid as edition_id,

            h.previous_version,

            h.new_version,

            h.previous_value,

            h.new_value,

            h.changed_fields,

            h.changed_at,

            'FULL_HISTORY'::text as source

        from private.platform_settings_history h

        where v_can_manage

            and h.setting_key in (
                'general',
                'branding',
                'branding_assets'
            )

        union all

        -- Edition-specific eligibility settings.

        select
            h.id,

            'ELIGIBILITY'::text,

            'EDITION_ELIGIBILITY_UPDATED'::text,

            h.changed_by,

            h.edition_id,

            h.previous_version,

            h.new_version,

            h.previous_value,

            h.new_value,

            array[
                'eligibility_configuration'
            ]::text[],

            h.changed_at,

            'FULL_HISTORY'::text

        from private.edition_eligibility_history h

        where v_can_manage

        union all

        -- Championship edition audit events.
        -- These contain audit metadata, not complete snapshots.

        select
            a.id,

            'CHAMPIONSHIP'::text,

            a.action,

            a.actor_user_id,

            a.resource_id,

            case
                when a.metadata ->> 'previousVersion'
                    ~ '^[0-9]{1,9}$'
                then (
                    a.metadata ->> 'previousVersion'
                )::integer
                else null
            end,

            case
                when a.metadata ->> 'newVersion'
                    ~ '^[0-9]{1,9}$'
                then (
                    a.metadata ->> 'newVersion'
                )::integer
                else null
            end,

            null::jsonb,

            a.metadata,

            coalesce(
                a.changed_fields,
                array[]::text[]
            ),

            a.occurred_at,

            'AUDIT_EVENT'::text

        from public.audit_logs a

        where v_can_manage

            and a.module = 'SETTINGS'::public.audit_module

            and a.outcome = 'SUCCESS'::public.audit_outcome

            and a.action in (
                'CHAMPIONSHIP_EDITION_CREATED',
                'CHAMPIONSHIP_EDITION_UPDATED'
            )

        union all

        -- Personal preferences.
        -- Even super administrators only see their own.

        select
            h.id,

            'PREFERENCES'::text,

            'ADMINISTRATOR_PREFERENCES_UPDATED'::text,

            h.user_id,

            null::uuid,

            h.previous_version,

            h.new_version,

            h.previous_value,

            h.new_value,

            h.changed_fields,

            h.changed_at,

            'FULL_HISTORY'::text

        from private.administrator_preferences_history h

        where h.user_id = v_actor
    ),

    filtered_records as (
        select *
        from history_records
        where
            p_category = 'ALL'
            or category = p_category
    ),

    paginated_records as (
        select *
        from filtered_records
        order by
            changed_at desc,
            category asc,
            id desc

        limit p_page_size

        offset (
            (p_page - 1)::bigint
            * p_page_size
        )
    )

    select jsonb_build_object(
        'canViewGlobalHistory',
        v_can_manage,

        'page',
        p_page,

        'pageSize',
        p_page_size,

        'total',
        (
            select count(*)
            from filtered_records
        ),

        'records',
        coalesce(
            (
                select jsonb_agg(
                    jsonb_build_object(
                        'id', r.id,
                        'category', r.category,
                        'action', r.action,
                        'actorId', r.actor_id,
                        'editionId', r.edition_id,
                        'previousVersion', r.previous_version,
                        'newVersion', r.new_version,
                        'previousValue', r.previous_value,
                        'newValue', r.new_value,
                        'changedFields', r.changed_fields,
                        'changedAt', r.changed_at,
                        'source', r.source
                    )

                    order by
                        r.changed_at desc,
                        r.category asc,
                        r.id desc
                )

                from paginated_records r
            ),
            '[]'::jsonb
        )
    )
    into v_result;

    return v_result;
end;
$$;


revoke all on function
public.get_settings_change_history(
    text,
    integer,
    integer
)
from public, anon, authenticated, service_role;


grant execute on function
public.get_settings_change_history(
    text,
    integer,
    integer
)
to authenticated;

commit;