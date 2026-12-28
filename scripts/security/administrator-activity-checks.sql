-- =====================================================
-- NPCMS PHASE 3.10.7
-- ADMINISTRATOR ACTIVITY SECURITY CHECKS
-- READ ONLY
-- =====================================================


-- 1. Confirm activity table RLS.

select

    tablename,

    rowsecurity

from pg_tables

where schemaname = 'public'

and tablename =
    'administrator_activity_logs';


-- 2. Confirm direct activity table access is denied.

select

    role_name,

    has_table_privilege(

        role_name,

        'public.administrator_activity_logs',

        'SELECT'

    ) as can_select,

    has_table_privilege(

        role_name,

        'public.administrator_activity_logs',

        'INSERT'

    ) as can_insert,

    has_table_privilege(

        role_name,

        'public.administrator_activity_logs',

        'UPDATE'

    ) as can_update,

    has_table_privilege(

        role_name,

        'public.administrator_activity_logs',

        'DELETE'

    ) as can_delete,

    has_table_privilege(

        role_name,

        'public.administrator_activity_logs',

        'TRUNCATE'

    ) as can_truncate

from (

    values

        ('anon'),

        ('authenticated'),

        ('service_role')

) as roles(role_name);


-- 3. Confirm activity retrieval permissions.

select

    role_name,

    has_function_privilege(

        role_name,

        'public.get_administrator_activity(text,text,integer,integer)',

        'EXECUTE'

    ) as can_retrieve_activity

from (

    values

        ('anon'),

        ('authenticated'),

        ('service_role')

) as roles(role_name);


-- 4. Confirm activity triggers.

select

    event_object_table,

    trigger_name,

    event_manipulation,

    action_timing

from information_schema.triggers

where trigger_name in (

    'track_administrator_invitation_activity',

    'track_administrator_membership_activity',

    'track_administrator_profile_activity',

    'administrator_activity_immutable'

)

order by

    event_object_table,

    trigger_name,

    event_manipulation;


-- 5. Confirm activity indexes.

select

    indexname,

    indexdef

from pg_indexes

where schemaname = 'public'

and tablename =
    'administrator_activity_logs';


-- 6. Confirm internal recording function permissions.

select

    role_name,

    has_function_privilege(

        role_name,

        'private.record_administrator_activity(public.administrator_activity_type,uuid,text,public.admin_role,public.admin_role,uuid,uuid,text,uuid,jsonb)',

        'EXECUTE'

    ) as can_record_arbitrary_activity

from (

    values

        ('anon'),

        ('authenticated'),

        ('service_role')

) as roles(role_name);


-- 7. Check for unexpected metadata keys.
-- Expected: no rows.

select

    activity.id,

    activity.activity_type,

    metadata.key

from public.administrator_activity_logs
    as activity

cross join lateral

    jsonb_object_keys(activity.details)
        as metadata(key)

where metadata.key not in (

    'status',

    'previousStatus',

    'newStatus',

    'membershipActive',

    'previousRole',

    'newRole',

    'previousStateId',

    'newStateId',

    'previousActive',

    'newActive',

    'scope',

    'field'

);


-- 8. Activity totals by type.

select

    activity_type,

    count(*) as total

from public.administrator_activity_logs

group by activity_type

order by total desc;


-- 9. Check unattributed events.

select

    activity_type,

    count(*) as unattributed_events

from public.administrator_activity_logs

where actor_user_id is null

group by activity_type;


-- 10. Review recent activity.

select

    id,

    activity_type,

    actor_name,

    actor_role,

    target_name,

    target_role,

    source_table,

    created_at

from public.administrator_activity_logs

order by created_at desc

limit 30;