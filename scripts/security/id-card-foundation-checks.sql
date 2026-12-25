-- =====================================================
-- NPCMS PHASE 3.9.1
-- ID CARD FOUNDATION SECURITY CHECKS
-- =====================================================


-- 1. Verify new tables and RLS.

select
    c.relname as table_name,
    c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n
    on n.oid = c.relnamespace
where n.nspname = 'public'
and c.relname in (
    'participant_id_cards',
    'participant_id_card_events'
);


-- 2. Verify authenticated and anonymous permissions.

select
    table_name,
    grantee,
    privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
and table_name in (
    'participant_id_cards',
    'participant_id_card_events'
)
and grantee in (
    'authenticated',
    'anon'
)
order by
    table_name,
    grantee,
    privilege_type;


-- 3. Verify row-level security policies.

select
    tablename,
    policyname,
    roles,
    cmd,
    qual,
    with_check
from pg_policies
where schemaname = 'public'
and tablename in (
    'participant_id_cards',
    'participant_id_card_events'
);


-- 4. Verify card lifecycle enum values.

select
    t.typname as enum_name,
    e.enumlabel as enum_value
from pg_type t
join pg_enum e
    on e.enumtypid = t.oid
join pg_namespace n
    on n.oid = t.typnamespace
where n.nspname = 'public'
and t.typname in (
    'id_card_status',
    'id_card_event_type'
)
order by
    t.typname,
    e.enumsortorder;


-- 5. Verify indexes.

select
    tablename,
    indexname,
    indexdef
from pg_indexes
where schemaname = 'public'
and tablename in (
    'participant_id_cards',
    'participant_id_card_events'
)
order by
    tablename,
    indexname;


-- 6. Verify triggers.

select
    event_object_table,
    trigger_name,
    event_manipulation,
    action_timing
from information_schema.triggers
where event_object_schema = 'public'
and (
    event_object_table in (
        'participant_id_cards',
        'participant_id_card_events'
    )
    or trigger_name =
        'participants_invalidate_id_cards'
)
order by
    event_object_table,
    trigger_name;


-- 7. Verify internal function permissions.

select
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
    ) as authenticated_execute

from pg_proc p

join pg_namespace n
    on n.oid = p.pronamespace

where n.nspname = 'private'

and p.proname in (
    'can_access_id_cards',
    'guard_id_card_record',
    'record_id_card_event',
    'prevent_id_card_event_mutation',
    'invalidate_participant_id_cards',
    'generate_id_card_number'
)

order by p.proname;


-- 8. Detect duplicate active cards.
-- Expected: zero rows.

select
    participant_id,
    edition_id,
    count(*) as active_cards
from public.participant_id_cards
where status = 'ACTIVE'
group by
    participant_id,
    edition_id
having count(*) > 1;


-- 9. Detect active cards belonging to
-- archived or unverified participants.
-- Expected: zero rows.

select
    c.id,
    c.card_number,
    c.status,
    p.verification_status,
    p.deleted_at
from public.participant_id_cards c
join public.participants p
    on p.id = c.participant_id
where c.status = 'ACTIVE'
and (
    p.deleted_at is not null
    or p.verification_status::text
        is distinct from 'VERIFIED'
);


-- 10. Detect cross-state or cross-edition references.
-- Expected: zero rows.

select
    c.id,
    c.card_number
from public.participant_id_cards c
join public.participants p
    on p.id = c.participant_id
where c.state_id <> p.state_id
or c.edition_id <> p.edition_id;


-- 11. Verify issued card history.
-- Expected: zero rows.

select
    c.id,
    c.card_number
from public.participant_id_cards c
where not exists (
    select 1
    from public.participant_id_card_events e
    where e.card_id = c.id
    and e.event_type = 'ISSUED'
);


-- 12. Confirm verification status enum values.

select
    t.typname as enum_name,
    e.enumlabel as enum_value
from pg_type t
join pg_enum e
    on e.enumtypid = t.oid
join pg_namespace n
    on n.oid = t.typnamespace
where n.nspname = 'public'
and t.typname ilike '%verification%'
order by
    t.typname,
    e.enumsortorder;