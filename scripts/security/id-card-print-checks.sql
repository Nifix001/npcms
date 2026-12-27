-- NPCMS Phase 3.9.5
-- Individual ID card print security checks.


-- 1. Confirm print RPC permissions.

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
    ) as authenticated_execute,

    has_function_privilege(
        'service_role',
        p.oid,
        'EXECUTE'
    ) as service_role_execute

from pg_proc p

join pg_namespace n
    on n.oid = p.pronamespace

where n.nspname = 'public'

and p.proname =
    'record_id_card_print_request';


-- 2. Recent individual print events.

select

    e.id,

    c.card_number,

    e.event_type,

    e.performed_by,

    e.reason,

    e.created_at

from public.participant_id_card_events e

join public.participant_id_cards c
    on c.id = e.card_id

where e.event_type = 'PRINT_REQUESTED'

order by e.created_at desc

limit 50;


-- 3. Print request totals by state.

select

    s.name as state_name,

    count(*) as print_requests

from public.participant_id_card_events e

join public.states s
    on s.id = e.state_id

where e.event_type = 'PRINT_REQUESTED'

group by s.name

order by print_requests desc;


-- 4. Detect print events with missing actors.
-- Expected: zero rows.

select

    id,

    card_id,

    created_at

from public.participant_id_card_events

where event_type = 'PRINT_REQUESTED'

and performed_by is null;


-- 5. Detect inconsistent event scope.
-- Expected: zero rows.

select

    e.id,

    e.card_id

from public.participant_id_card_events e

join public.participant_id_cards c
    on c.id = e.card_id

where e.event_type = 'PRINT_REQUESTED'

and (

    e.participant_id
        is distinct from c.participant_id

    or e.state_id
        is distinct from c.state_id

    or e.edition_id
        is distinct from c.edition_id

);


-- 6. Print request distribution.

select

    reason,

    count(*) as total

from public.participant_id_card_events

where event_type = 'PRINT_REQUESTED'

group by reason

order by total desc;