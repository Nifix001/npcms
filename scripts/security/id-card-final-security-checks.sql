-- =====================================================
-- NPCMS ID CARD MODULE
-- FINAL READ-ONLY SECURITY CHECKS
-- =====================================================


-- 1. Dashboard RPC permissions

select
    role_name,

    has_function_privilege(
        role_name,
        'public.get_id_card_dashboard(uuid,uuid,text,text,integer,integer)',
        'EXECUTE'
    ) as dashboard_access,

    has_function_privilege(
        role_name,
        'public.get_id_card_dashboard_options()',
        'EXECUTE'
    ) as filter_access

from (
    values
        ('anon'),
        ('authenticated'),
        ('service_role')
) as roles(role_name);


-- 2. ID card table permissions

select
    role_name,

    has_table_privilege(
        role_name,
        'public.participant_id_cards',
        'SELECT'
    ) as can_select,

    has_table_privilege(
        role_name,
        'public.participant_id_cards',
        'INSERT'
    ) as can_insert,

    has_table_privilege(
        role_name,
        'public.participant_id_cards',
        'UPDATE'
    ) as can_update,

    has_table_privilege(
        role_name,
        'public.participant_id_cards',
        'DELETE'
    ) as can_delete

from (
    values
        ('anon'),
        ('authenticated')
) as roles(role_name);


-- 3. Credential table access
-- All results should be false.

select
    role_name,

    has_table_privilege(
        role_name,
        'private.id_card_credentials',
        'SELECT'
    ) as can_read_credentials,

    has_table_privilege(
        role_name,
        'private.id_card_credentials',
        'INSERT'
    ) as can_create_credentials,

    has_table_privilege(
        role_name,
        'private.id_card_credentials',
        'UPDATE'
    ) as can_modify_credentials

from (
    values
        ('anon'),
        ('authenticated'),
        ('service_role')
) as roles(role_name);


-- 4. RLS configuration

select
    schemaname,
    tablename,
    rowsecurity

from pg_tables

where (
    schemaname = 'public'

    and tablename in (
        'participant_id_cards',
        'participant_id_card_events'
    )
)

or (
    schemaname = 'private'

    and tablename in (
        'id_card_credentials',
        'id_card_issuance_requests',
        'id_card_reissuance_requests'
    )
)

order by
    schemaname,
    tablename;


-- 5. Inspect ID card policies

select
    schemaname,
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


-- 6. Multiple active cards
-- Expected: no rows.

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


-- 7. Card jurisdiction mismatch
-- Expected: 0.

select count(*) as scope_mismatches

from public.participant_id_cards as card

left join public.participants as participant

    on participant.id =
        card.participant_id

    and participant.state_id =
        card.state_id

    and participant.edition_id =
        card.edition_id

where participant.id is null;


-- 8. Active cards belonging to
-- archived or unverified participants
-- Expected: 0.

select count(*) as invalid_active_cards

from public.participant_id_cards as card

join public.participants as participant

    on participant.id =
        card.participant_id

where card.status = 'ACTIVE'

and (
    participant.deleted_at is not null

    or participant.verification_status
        <> 'VERIFIED'
);


-- 9. Missing active credentials
-- Expected: 0.

select count(*) as missing_credentials

from public.participant_id_cards as card

left join private.id_card_credentials
    as credential

    on credential.card_id =
        card.id

where card.status = 'ACTIVE'

and (
    credential.card_id is null

    or credential.revoked_at is not null
);


-- 10. Terminal cards with live credentials
-- Expected: 0.

select count(*) as live_terminal_credentials

from public.participant_id_cards as card

join private.id_card_credentials
    as credential

    on credential.card_id =
        card.id

where card.status <> 'ACTIVE'

and credential.revoked_at is null;


-- 11. Broken replacement chains
-- Expected: 0.

select count(*) as broken_version_chains

from public.participant_id_cards as card

join public.participant_id_cards
    as previous

    on previous.id =
        card.previous_card_id

where card.version <>
    previous.version + 1

or card.participant_id <>
    previous.participant_id

or card.state_id <>
    previous.state_id

or card.edition_id <>
    previous.edition_id

or previous.status = 'ACTIVE';


-- 12. Multiple replacement successors
-- Expected: no rows.

select
    previous_card_id,
    count(*) as successors

from public.participant_id_cards

where previous_card_id is not null

group by previous_card_id

having count(*) > 1;


-- 13. Cards without issuance events
-- Expected: 0.

select count(*) as missing_issuance_events

from public.participant_id_cards as card

where not exists (
    select 1

    from public.participant_id_card_events
        as event

    where event.card_id =
        card.id

    and event.event_type =
        'ISSUED'
);


-- 14. Ineligible active cards
-- Investigate any nonzero result.
-- Run on staging first for large datasets.

select count(*) as ineligible_active_cards

from public.participant_id_cards as card

where card.status = 'ACTIVE'

and card.expires_at > now()

and coalesce(
    (
        private.evaluate_id_card_eligibility(
            card.participant_id
        ) ->> 'eligible'
    )::boolean,

    false
) is not true;


-- 15. Expired cards awaiting reconciliation

select count(*) as pending_expiration

from public.participant_id_cards

where status = 'ACTIVE'

and expires_at <= now();


-- 16. Public verification must reject
-- all terminal or expired credentials.
-- Expected: 0.

select count(*) as incorrectly_valid_credentials

from public.participant_id_cards as card

join private.id_card_credentials
    as credential

    on credential.card_id =
        card.id

where (
    card.status <> 'ACTIVE'

    or card.expires_at <= now()

    or credential.revoked_at is not null
)

and public.verify_id_card_credential(
    credential.token_hash
) is true;


-- 17. Card totals by state

select
    state.name,

    count(card.id) as total_cards,

    count(card.id) filter (
        where card.status = 'ACTIVE'

        and card.expires_at > now()
    ) as active_cards,

    count(card.id) filter (
        where card.status = 'REVOKED'
    ) as revoked_cards,

    count(card.id) filter (
        where card.status = 'SUPERSEDED'
    ) as superseded_cards,

    count(card.id) filter (
        where card.status = 'EXPIRED'

        or (
            card.status = 'ACTIVE'

            and card.expires_at <= now()
        )
    ) as expired_cards

from public.states as state

left join public.participant_id_cards
    as card

    on card.state_id =
        state.id

group by
    state.id,
    state.name

order by state.name;