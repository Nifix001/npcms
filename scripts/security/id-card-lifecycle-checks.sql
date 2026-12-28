-- =====================================================
-- 1. REISSUANCE RPC PERMISSIONS
-- =====================================================

select
    role_name,

    has_function_privilege(
        role_name,
        'public.reissue_participant_id_card(uuid,uuid,uuid,uuid,text,text,text,integer)',
        'EXECUTE'
    ) as can_reissue,

    has_function_privilege(
        role_name,
        'public.get_participant_id_card_lifecycle(uuid)',
        'EXECUTE'
    ) as can_view_history

from (
    values
        ('anon'),
        ('authenticated'),
        ('service_role')
) as roles(role_name);

-- =====================================================
-- 2. PRIVATE REQUEST TABLE RLS
-- =====================================================

select
    schemaname,
    tablename,
    rowsecurity

from pg_tables

where schemaname = 'private'

and tablename =
    'id_card_reissuance_requests';

-- =====================================================
-- 3. MULTIPLE ACTIVE CARDS
-- Expected: no rows
-- =====================================================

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

-- =====================================================
-- 4. MULTIPLE SUCCESSORS
-- Expected: no rows
-- =====================================================

select
    previous_card_id,
    count(*) as successors

from public.participant_id_cards

where previous_card_id is not null

group by previous_card_id

having count(*) > 1;

-- =====================================================
-- 5. INVALID VERSION CHAINS
-- Expected: 0
-- =====================================================

select count(*) as invalid_version_chains

from public.participant_id_cards as card

join public.participant_id_cards as previous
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

-- =====================================================
-- 6. TERMINAL CARDS WITH UNREVOKED CREDENTIALS
-- Expected: 0
-- =====================================================

select count(*) as invalid_terminal_credentials

from public.participant_id_cards as card

join private.id_card_credentials as credential
    on credential.card_id =
        card.id

where card.status <> 'ACTIVE'

and credential.revoked_at is null;

-- =====================================================
-- 7. ACTIVE CARDS WITHOUT VALID CREDENTIALS
-- Expected: 0
-- =====================================================

select count(*) as active_cards_without_credentials

from public.participant_id_cards as card

left join private.id_card_credentials as credential
    on credential.card_id =
        card.id

where card.status = 'ACTIVE'

and (
    credential.card_id is null

    or credential.revoked_at is not null
);

-- =====================================================
-- 8. REPLACEMENTS WITHOUT ISSUANCE EVENTS
-- Expected: 0
-- =====================================================

select count(*) as missing_replacement_events

from public.participant_id_cards as card

where card.previous_card_id is not null

and not exists (
    select 1

    from public.participant_id_card_events
        as event

    where event.card_id =
        card.id

    and event.event_type =
        'ISSUED'
);

-- =====================================================
-- 9. INVALID REISSUANCE REQUEST ASSOCIATIONS
-- Expected: 0
-- =====================================================

select count(*) as invalid_reissuance_requests

from private.id_card_reissuance_requests
    as request

join public.participant_id_cards
    as replacement

    on replacement.id =
        request.replacement_card_id

where replacement.previous_card_id
    is distinct from
        request.previous_card_id

or replacement.issued_by <>
    request.actor_id;

-- =====================================================
-- 10. CARD LIFECYCLE STATISTICS
-- =====================================================

select
    status,
    count(*) as total_cards

from public.participant_id_cards

group by status

order by status;

-- =====================================================
-- 11. REPLACEMENT STATISTICS
-- =====================================================

select
    count(*) as total_replacements,

    count(
        distinct previous_card_id
    ) as replaced_cards

from private.id_card_reissuance_requests;

-- =====================================================
-- 12. ACTIVE CARDS PAST EXPIRATION
-- May be nonzero until expiration reconciliation.
-- Public verification must reject these cards.
-- =====================================================

select count(*) as expired_active_cards

from public.participant_id_cards

where status = 'ACTIVE'

and expires_at <= now();