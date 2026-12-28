-- =====================================================
-- NPCMS PHASE 3.10.6
-- ADMINISTRATOR PROFILE SECURITY CHECKS
-- READ ONLY
-- =====================================================


-- 1. Confirm profile history RLS.

select

    tablename,

    rowsecurity

from pg_tables

where schemaname = 'public'

and tablename =
    'administrator_profile_history';


-- 2. Confirm direct table access is denied.

select

    role_name,

    has_table_privilege(

        role_name,

        'public.administrator_profile_history',

        'SELECT'

    ) as can_select,

    has_table_privilege(

        role_name,

        'public.administrator_profile_history',

        'INSERT'

    ) as can_insert,

    has_table_privilege(

        role_name,

        'public.administrator_profile_history',

        'UPDATE'

    ) as can_update,

    has_table_privilege(

        role_name,

        'public.administrator_profile_history',

        'DELETE'

    ) as can_delete

from (

    values

        ('anon'),

        ('authenticated'),

        ('service_role')

) as roles(role_name);


-- 3. Confirm restricted RPC permissions.

select

    role_name,

    has_function_privilege(

        role_name,

        'public.get_my_administrator_profile()',

        'EXECUTE'

    ) as can_read_profile,

    has_function_privilege(

        role_name,

        'public.update_my_administrator_profile(uuid,text,text)',

        'EXECUTE'

    ) as can_update_profile,

    has_function_privilege(

        role_name,

        'public.get_my_administrator_profile_history()',

        'EXECUTE'

    ) as can_read_history

from (

    values

        ('anon'),

        ('authenticated'),

        ('service_role')

) as roles(role_name);


-- 4. Confirm unrestricted profile updates are denied.

select

    has_table_privilege(

        'authenticated',

        'public.profiles',

        'UPDATE'

    ) as unrestricted_profile_update;


-- 5. Check unauthorized column-level grants.

select

    column_name,

    privilege_type

from information_schema.column_privileges

where table_schema = 'public'

and table_name = 'profiles'

and grantee = 'authenticated'

and privilege_type = 'UPDATE';


-- 6. Check invalid profile history.
-- Expected: 0.

select count(*) as invalid_history_records

from public.administrator_profile_history

where previous_full_name = new_full_name

or char_length(btrim(new_full_name))
    not between 2 and 150;


-- 7. Confirm history immutability trigger.

select

    trigger_name,

    event_manipulation,

    action_timing

from information_schema.triggers

where event_object_schema = 'public'

and event_object_table =
    'administrator_profile_history';


-- 8. Review recent profile updates.

select

    user_id,

    previous_full_name,

    new_full_name,

    created_at

from public.administrator_profile_history

order by created_at desc

limit 20;