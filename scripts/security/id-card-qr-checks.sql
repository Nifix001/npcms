-- =====================================================
-- NPCMS PHASE 3.9.2
-- QR CREDENTIAL SECURITY CHECKS
-- =====================================================


-- 1. Verify private credential table and RLS.

select
    n.nspname as schema_name,

    c.relname as table_name,

    c.relrowsecurity as rls_enabled

from pg_class c

join pg_namespace n
    on n.oid = c.relnamespace

where n.nspname = 'private'

and c.relname = 'id_card_credentials';


-- 2. Verify direct table access is denied.

select

    role_name,

    has_table_privilege(
        role_name,
        'private.id_card_credentials',
        'SELECT'
    ) as can_select,

    has_table_privilege(
        role_name,
        'private.id_card_credentials',
        'INSERT'
    ) as can_insert,

    has_table_privilege(
        role_name,
        'private.id_card_credentials',
        'UPDATE'
    ) as can_update,

    has_table_privilege(
        role_name,
        'private.id_card_credentials',
        'DELETE'
    ) as can_delete

from unnest(
    array[
        'anon',
        'authenticated',
        'service_role'
    ]
) as roles(role_name);


-- 3. Verify RPC execution permissions.

select

    n.nspname as schema_name,

    p.proname as function_name,

    has_function_privilege(
        'anon',
        p.oid,
        'EXECUTE'
    ) as anon_execute,

    has_function_privilege(
        'authenticated',
        p.oid,
        'EXECUTE'
    ) as authenticated_execute,

    has_function_privilege(
        'service_role',
        p.oid,
        'EXECUTE'
    ) as service_role_execute

from pg_proc p

join pg_namespace n
    on n.oid = p.pronamespace

where p.proname in (
    'create_id_card_credential',

    'get_id_card_credential',

    'verify_id_card_credential',

    'revoke_participant_id_card',

    'expire_participant_id_cards'
)

and n.nspname in (
    'public',
    'private'
)

order by
    n.nspname,
    p.proname;


-- 4. Verify automatic revocation triggers.

select

    event_object_schema,

    event_object_table,

    trigger_name,

    event_manipulation,

    action_timing

from information_schema.triggers

where trigger_name in (
    'id_card_credentials_guard',

    'participant_id_cards_revoke_credential',

    'participant_id_cards_require_credential'
);


-- 5. Verify deferred credential constraint.

select

    tgname,

    tgdeferrable,

    tginitdeferred

from pg_trigger

where tgname =
    'participant_id_cards_require_credential';


-- 6. Detect active cards without credentials.
-- Expected: zero rows.

select
    c.id,
    c.card_number

from public.participant_id_cards c

left join private.id_card_credentials q
    on q.card_id = c.id

where c.status = 'ACTIVE'

and (
    q.card_id is null

    or q.revoked_at is not null
);


-- 7. Detect invalidated cards with live credentials.
-- Expected: zero rows.

select
    c.id,
    c.card_number,
    c.status

from public.participant_id_cards c

join private.id_card_credentials q
    on q.card_id = c.id

where c.status <> 'ACTIVE'

and q.revoked_at is null;


-- 8. Detect duplicate token digests.
-- Expected: zero rows.

select count(*) as duplicate_count

from private.id_card_credentials

group by token_hash

having count(*) > 1;


-- 9. Unknown credentials must fail verification.
-- Expected: false.

select public.verify_id_card_credential(
    repeat('0', 64)
) as unknown_token_valid;


-- 10. Invalid token formats must fail.
-- Expected: false.

select public.verify_id_card_credential(
    'invalid-token'
) as malformed_token_valid;


-- 11. Verify stored credential counts.
-- Does not expose credential values.

select

    count(*) as total_credentials,

    count(*) filter (
        where revoked_at is null
    ) as unrevoked_credentials,

    count(*) filter (
        where revoked_at is not null
    ) as revoked_credentials

from private.id_card_credentials;