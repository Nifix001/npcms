begin;

-- =====================================================
-- NPCMS PHASE 3.12.8
-- SETTINGS INTEGRITY TESTS
-- =====================================================


-- =====================================================
-- Test 1: Required settings records
-- =====================================================

do $$
declare
    v_key text;
begin
    foreach v_key in array array[
        'general',
        'branding'
    ]
    loop
        if not exists (
            select 1
            from private.platform_settings
            where setting_key = v_key
        ) then
            raise exception
                'FAIL: Missing settings record: %',
                v_key;
        end if;

        raise notice
            'PASS: Settings record exists: %',
            v_key;
    end loop;
end;
$$;


-- =====================================================
-- Test 2: General and branding validation
-- =====================================================

do $$
begin
    if exists (
        select 1
        from private.platform_settings
        where setting_key = 'general'

            and private.is_valid_general_platform_settings(
                setting_value
            ) is distinct from true
    ) then
        raise exception
            'FAIL: Invalid general platform configuration';
    end if;

    if exists (
        select 1
        from private.platform_settings
        where setting_key = 'branding'

            and private.is_valid_branding_settings(
                setting_value
            ) is distinct from true
    ) then
        raise exception
            'FAIL: Invalid branding configuration';
    end if;

    raise notice
        'PASS: General and branding configuration valid';
end;
$$;


-- =====================================================
-- Test 3: Reject malformed branding configurations
-- =====================================================

do $$
declare
    v_branding jsonb;
begin
    select setting_value
    into strict v_branding
    from private.platform_settings
    where setting_key = 'branding';

    if private.is_valid_branding_settings(
        v_branding || jsonb_build_object(
            'primaryColor',
            '#FFFFFF'
        )
    ) is distinct from false then
        raise exception
            'FAIL: Invalid primary colour accepted';
    end if;

    if private.is_valid_branding_settings(
        v_branding || jsonb_build_object(
            'cardHeading',
            repeat('A', 100)
        )
    ) is distinct from false then
        raise exception
            'FAIL: Excessive card heading accepted';
    end if;

    if private.is_valid_branding_settings(
        v_branding - 'cardFooter'
    ) is distinct from false then
        raise exception
            'FAIL: Missing branding field accepted';
    end if;

    if private.is_valid_branding_settings(
        v_branding || jsonb_build_object(
            'unexpectedField',
            'unexpected'
        )
    ) is distinct from false then
        raise exception
            'FAIL: Unexpected branding field accepted';
    end if;

    raise notice
        'PASS: Invalid branding configurations rejected';
end;
$$;


-- =====================================================
-- Test 4: Platform settings history version sequence
-- =====================================================

do $$
begin
    if exists (
        select 1
        from private.platform_settings_history
        where new_version <> previous_version + 1
    ) then
        raise exception
            'FAIL: Invalid settings history version sequence';
    end if;

    if exists (
        select 1
        from private.platform_settings_history
        where previous_value = new_value
    ) then
        raise exception
            'FAIL: No-op settings history record found';
    end if;

    raise notice
        'PASS: Settings history version integrity';
end;
$$;


-- =====================================================
-- Test 5: Latest history matches current configuration
-- =====================================================

do $$
begin
    if exists (
        select 1

        from private.platform_settings s

        join lateral (
            select
                h.new_version,
                h.new_value

            from private.platform_settings_history h

            where h.setting_key = s.setting_key

            order by h.new_version desc

            limit 1
        ) latest on true

        where
            latest.new_version <> s.version

            or latest.new_value
                is distinct from s.setting_value
    ) then
        raise exception
            'FAIL: Current settings differ from latest history';
    end if;

    if exists (
        select 1
        from private.platform_settings s

        where s.version > 1

            and not exists (
                select 1
                from private.platform_settings_history h
                where h.setting_key = s.setting_key
            )
    ) then
        raise exception
            'FAIL: Versioned settings have no history';
    end if;

    raise notice
        'PASS: Current settings match latest history';
end;
$$;


-- =====================================================
-- Test 6: History continuity
-- =====================================================

do $$
begin
    if exists (
        with ordered_history as (
            select
                setting_key,
                previous_version,
                previous_value,

                lag(new_version) over (
                    partition by setting_key
                    order by new_version
                ) as preceding_version,

                lag(new_value) over (
                    partition by setting_key
                    order by new_version
                ) as preceding_value

            from private.platform_settings_history
        )

        select 1
        from ordered_history

        where preceding_version is not null

            and (
                previous_version <> preceding_version

                or previous_value
                    is distinct from preceding_value
            )
    ) then
        raise exception
            'FAIL: Settings history continuity broken';
    end if;

    raise notice
        'PASS: Settings history continuity verified';
end;
$$;


-- =====================================================
-- Test 7: Platform history and audit consistency
-- =====================================================

do $$
begin
    if exists (
        select 1
        from private.platform_settings_history h

        where h.setting_key in (
            'general',
            'branding'
        )

        and not exists (
            select 1
            from public.audit_logs a

            where a.event_id = h.id

                and a.action =
                    'PLATFORM_SETTINGS_UPDATED'

                and a.actor_user_id =
                    h.changed_by

                and a.request_id =
                    h.request_id

                and a.outcome = 'SUCCESS'

                and a.module = 'SETTINGS'
        )
    ) then
        raise exception
            'FAIL: Platform settings audit event missing';
    end if;

    raise notice
        'PASS: General and branding audit consistency';
end;
$$;


-- =====================================================
-- Test 8: Eligibility configuration integrity
-- =====================================================

do $$
begin
    if exists (
        select 1
        from public.championship_editions e

        where not (
            (
                e.eligibility_min_age is null

                and e.eligibility_max_age is null

                and e.eligibility_reference_date is null
            )

            or

            (
                e.eligibility_min_age is not null

                and e.eligibility_max_age is not null

                and e.eligibility_reference_date is not null

                and e.eligibility_min_age
                    between 0 and 100

                and e.eligibility_max_age
                    between 0 and 100

                and e.eligibility_min_age
                    <= e.eligibility_max_age

                and isfinite(
                    e.eligibility_reference_date
                )
            )
        )
    ) then
        raise exception
            'FAIL: Invalid edition eligibility configuration';
    end if;

    raise notice
        'PASS: Edition eligibility integrity';
end;
$$;


-- =====================================================
-- Test 9: Eligibility audit consistency
-- =====================================================

do $$
begin
    if exists (
        select 1
        from private.edition_eligibility_history h

        where not exists (
            select 1
            from public.audit_logs a

            where a.event_id = h.id

                and a.action =
                    'EDITION_ELIGIBILITY_UPDATED'

                and a.actor_user_id =
                    h.changed_by

                and a.request_id =
                    h.request_id

                and a.outcome = 'SUCCESS'
        )
    ) then
        raise exception
            'FAIL: Eligibility audit event missing';
    end if;

    raise notice
        'PASS: Eligibility audit consistency';
end;
$$;


-- =====================================================
-- Test 10: Current championship edition
-- =====================================================

do $$
declare
    v_current_count integer;
begin
    select count(*)
    into v_current_count
    from public.championship_editions
    where is_current = true;

    if v_current_count <> 1 then
        raise exception
            'FAIL: Expected exactly one current edition, found %',
            v_current_count;
    end if;

    raise notice
        'PASS: Exactly one current championship edition';
end;
$$;


-- =====================================================
-- Test 11: Personal preference history
-- =====================================================

do $$
begin
    if exists (
        select 1
        from private.administrator_preferences_history
        where new_version <> previous_version + 1
    ) then
        raise exception
            'FAIL: Invalid preference history version sequence';
    end if;

    if exists (
        select 1
        from private.administrator_preferences_history h

        where not exists (
            select 1
            from public.audit_logs a

            where a.event_id = h.id

                and a.action =
                    'ADMINISTRATOR_PREFERENCES_UPDATED'

                and a.actor_user_id = h.user_id

                and a.resource_id = h.user_id

                and a.outcome = 'SUCCESS'
        )
    ) then
        raise exception
            'FAIL: Personal preference audit event missing';
    end if;

    raise notice
        'PASS: Personal preference audit consistency';
end;
$$;


-- =====================================================
-- Final result
-- =====================================================

select
    'SETTINGS_INTEGRITY_TESTS_PASSED'
        as result;

rollback;