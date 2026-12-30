begin;

-- =====================================================
-- NPCMS PHASE 3.12.8
-- SETTINGS SECURITY REGRESSION TESTS
-- =====================================================

-- Test 1: Required settings tables exist.

do $$
declare
    v_table text;
begin
    foreach v_table in array array[
        'private.platform_settings',
        'private.platform_settings_history',
        'private.edition_eligibility_history',
        'private.administrator_preferences_history'
    ]
    loop
        if to_regclass(v_table) is null then
            raise exception
                'FAIL: Required table missing: %',
                v_table;
        end if;

        raise notice
            'PASS: Required table exists: %',
            v_table;
    end loop;
end;
$$;


-- =====================================================
-- Test 2: Private settings table permissions
-- =====================================================

do $$
declare
    v_table text;
    v_role text;
    v_privilege text;
begin
    foreach v_table in array array[
        'private.platform_settings',
        'private.platform_settings_history',
        'private.edition_eligibility_history',
        'private.administrator_preferences_history'
    ]
    loop
        foreach v_role in array array[
            'anon',
            'authenticated'
        ]
        loop
            foreach v_privilege in array array[
                'SELECT',
                'INSERT',
                'UPDATE',
                'DELETE',
                'TRUNCATE',
                'REFERENCES',
                'TRIGGER'
            ]
            loop
                if has_table_privilege(
                    v_role,
                    v_table,
                    v_privilege
                ) then
                    raise exception
                        'FAIL: Role % has % access to %',
                        v_role,
                        v_privilege,
                        v_table;
                end if;
            end loop;
        end loop;

        raise notice
            'PASS: Direct table access denied: %',
            v_table;
    end loop;
end;
$$;


-- =====================================================
-- Test 3: Row-level security
-- =====================================================

do $$
declare
    v_table text;
    v_rls_enabled boolean;
begin
    foreach v_table in array array[
        'private.platform_settings',
        'private.platform_settings_history',
        'private.edition_eligibility_history',
        'private.administrator_preferences_history'
    ]
    loop
        select c.relrowsecurity
        into v_rls_enabled
        from pg_catalog.pg_class c
        where c.oid = to_regclass(v_table);

        if v_rls_enabled is distinct from true then
            raise exception
                'FAIL: RLS disabled on %',
                v_table;
        end if;

        raise notice
            'PASS: RLS enabled on %',
            v_table;
    end loop;
end;
$$;


-- =====================================================
-- Test 4: Required protected settings RPCs
-- =====================================================

do $$
declare
    v_signature text;
    v_function regprocedure;
    v_security_definer boolean;
    v_configuration text[];
begin
    foreach v_signature in array array[
        'public.get_branding_settings()',

        'public.update_branding_settings(uuid,integer,jsonb)',

        'public.get_championship_settings()',

        'public.get_edition_eligibility_settings()',

        'public.update_edition_eligibility_settings(uuid,uuid,integer,integer,integer,date)',

        'public.get_settings_change_history(text,integer,integer)'
    ]
    loop
        v_function :=
            to_regprocedure(v_signature);

        if v_function is null then
            raise exception
                'FAIL: Missing RPC: %',
                v_signature;
        end if;

        if has_function_privilege(
            'anon',
            v_function::oid,
            'EXECUTE'
        ) then
            raise exception
                'FAIL: Anonymous execution allowed: %',
                v_signature;
        end if;

        if not has_function_privilege(
            'authenticated',
            v_function::oid,
            'EXECUTE'
        ) then
            raise exception
                'FAIL: Authenticated execution missing: %',
                v_signature;
        end if;

        select
            p.prosecdef,
            p.proconfig
        into
            v_security_definer,
            v_configuration
        from pg_catalog.pg_proc p
        where p.oid = v_function::oid;

        if not v_security_definer then
            raise exception
                'FAIL: SECURITY DEFINER missing: %',
                v_signature;
        end if;

        if not exists (
            select 1
            from unnest(
                coalesce(
                    v_configuration,
                    array[]::text[]
                )
            ) as config(value)
            where config.value in (
                'search_path=""',
                'search_path='
            )
        ) then
            raise exception
                'FAIL: Restricted search_path missing: %',
                v_signature;
        end if;

        raise notice
            'PASS: RPC security verified: %',
            v_signature;
    end loop;
end;
$$;


-- =====================================================
-- Test 5: History mutation protection
-- =====================================================

do $$
declare
    v_table text;
    v_event integer;
begin
    foreach v_table in array array[
        'private.platform_settings_history',
        'private.edition_eligibility_history',
        'private.administrator_preferences_history'
    ]
    loop
        -- PostgreSQL trigger event bits:
        -- DELETE = 8
        -- UPDATE = 16
        -- TRUNCATE = 32

        foreach v_event in array array[
            8,
            16,
            32
        ]
        loop
            if not exists (
                select 1
                from pg_catalog.pg_trigger t
                where t.tgrelid =
                    to_regclass(v_table)

                    and not t.tgisinternal

                    and t.tgenabled in ('O', 'A')

                    and (
                        t.tgtype::integer & 2
                    ) = 2

                    and (
                        t.tgtype::integer & v_event
                    ) = v_event
            ) then
                raise exception
                    'FAIL: History protection trigger missing on %, event %',
                    v_table,
                    v_event;
            end if;
        end loop;

        raise notice
            'PASS: History protection triggers present: %',
            v_table;
    end loop;
end;
$$;


-- =====================================================
-- Test 6: Authenticated role without a user identity
-- =====================================================

set local role authenticated;

select set_config(
    'request.jwt.claims',
    '{}',
    true
);

select set_config(
    'request.jwt.claim.sub',
    '',
    true
);

do $$
begin
    if auth.uid() is not null then
        raise exception
            'FAIL: Test identity was not cleared';
    end if;

    begin
        perform public.get_branding_settings();

        raise exception
            'FAIL: Branding access without identity';

    exception
        when insufficient_privilege then
            raise notice
                'PASS: Branding rejects missing identity';
    end;

    begin
        perform public.get_championship_settings();

        raise exception
            'FAIL: Championship access without identity';

    exception
        when insufficient_privilege then
            raise notice
                'PASS: Championship rejects missing identity';
    end;

    begin
        perform public.get_edition_eligibility_settings();

        raise exception
            'FAIL: Eligibility access without identity';

    exception
        when insufficient_privilege then
            raise notice
                'PASS: Eligibility rejects missing identity';
    end;

    begin
        perform public.get_settings_change_history(
            'ALL',
            1,
            20
        );

        raise exception
            'FAIL: History access without identity';

    exception
        when insufficient_privilege then
            raise notice
                'PASS: History rejects missing identity';
    end;
end;
$$;

reset role;

rollback;