-- =====================================================
-- NPCMS PHASE 3.9.3
-- ID CARD ISSUANCE SECURITY CHECKS
-- =====================================================


-- 1. Verify private issuance request table.

select
    n.nspname as schema_name,
    c.relname as table_name,
    c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n
    on n.oid = c.relnamespace
where n.nspname = 'private'
and c.relname = 'id_card_issuance_requests';


-- 2. Verify function permissions.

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

    'evaluate_id_card_eligibility',

    'get_id_card_eligibility',

    'issue_participant_id_card',

    'get_id_card_expiration',

    'invalidate_cards_for_participant'

)

order by n.nspname, p.proname;


-- 3. Duplicate active cards.
-- Expected: zero rows.

select

    participant_id,

    edition_id,

    count(*) as active_cards

from public.participant_id_cards

where status = 'ACTIVE'

group by participant_id, edition_id

having count(*) > 1;


-- 4. Active cards without valid credentials.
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


-- 5. Active cards belonging to ineligible participants.
-- Expected: zero rows.

select

    c.id,

    c.card_number,

    private.evaluate_id_card_eligibility(
        c.participant_id
    ) -> 'checks' as eligibility_checks

from public.participant_id_cards c

where c.status = 'ACTIVE'

and c.expires_at > now()

and not coalesce(

    (

        private.evaluate_id_card_eligibility(
            c.participant_id
        ) ->> 'eligible'

    )::boolean,

    false

);


-- 6. Detect issuance requests linked to another participant.
-- Expected: zero rows.

select

    r.request_id,

    r.participant_id,

    c.participant_id as card_participant_id

from private.id_card_issuance_requests r

join public.participant_id_cards c
    on c.id = r.card_id

where r.participant_id <> c.participant_id;


-- 7. Verify material-change invalidation triggers.

select

    event_object_table,

    trigger_name,

    event_manipulation,

    action_timing

from information_schema.triggers

where trigger_name in (

    'participant_sport_entries_invalidate_cards',

    'participant_documents_invalidate_cards',

    'participants_invalidate_id_cards',

    'participant_id_cards_revoke_credential'

)

order by event_object_table, trigger_name;


-- 8. Inspect biometric capture source distribution.

select

    capture_source,

    capture_status,

    count(*) as total

from public.participant_biometric_captures

where is_current = true

and archived_at is null

group by capture_source, capture_status;


-- 9. Inspect biometric exemption status distribution.

select

    status,

    count(*) as total

from public.participant_biometric_exemptions

group by status;


-- 10. Confirm card expiration policy.

select

    id,

    name,

    year,

    private.get_id_card_expiration(
        id
    ) as card_expiration

from public.championship_editions

order by year desc;


-- 11. Confirm issuance statistics.

select

    status,

    count(*) as total_cards

from public.participant_id_cards

group by status;