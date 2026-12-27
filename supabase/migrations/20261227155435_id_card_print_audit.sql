begin;

create or replace function public.record_id_card_print_request(
    p_card_id uuid,
    p_actor_id uuid,
    p_format text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare

    v_card public.participant_id_cards%rowtype;

    v_participant_id uuid;

    v_event_id uuid;

    v_eligibility jsonb;

begin

    if p_card_id is null
        or p_actor_id is null
        or p_format is null
        or p_format not in ('CR80', 'A4')
    then

        raise exception
            'Invalid card print request'
            using errcode = '22023';

    end if;


    perform set_config(
        'request.jwt.claim.sub',
        p_actor_id::text,
        true
    );

    perform set_config(
        'request.jwt.claims',
        jsonb_build_object(
            'sub', p_actor_id,
            'role', 'authenticated'
        )::text,
        true
    );


    select participant_id

    into v_participant_id

    from public.participant_id_cards

    where id = p_card_id;


    if not found then

        raise exception
            'Card not found or access denied'
            using errcode = '42501';

    end if;


    -- Maintain participant-first lock ordering.

    perform 1

    from public.participants

    where id = v_participant_id

    for update;


    select *

    into v_card

    from public.participant_id_cards

    where id = p_card_id

    for update;


    if not found

        or not coalesce(
            private.can_access_id_cards(
                v_card.state_id
            ),
            false
        )

    then

        raise exception
            'Card not found or access denied'
            using errcode = '42501';

    end if;


    if v_card.status <> 'ACTIVE'

        or v_card.expires_at <= now()

    then

        raise exception
            'Only active ID cards can be printed'
            using errcode = '55000';

    end if;


    v_eligibility :=
        private.evaluate_id_card_eligibility(
            v_card.participant_id
        );


    if not coalesce(
        (v_eligibility ->> 'eligible')::boolean,
        false
    )

        or (v_eligibility ->> 'existingCardId')
            is distinct from v_card.id::text

    then

        raise exception
            'Card no longer meets eligibility requirements'
            using errcode = '55000';

    end if;


    insert into public.participant_id_card_events (

        card_id,

        participant_id,

        state_id,

        edition_id,

        event_type,

        performed_by,

        reason

    )
    values (

        v_card.id,

        v_card.participant_id,

        v_card.state_id,

        v_card.edition_id,

        'PRINT_REQUESTED',

        p_actor_id,

        'Individual ID card PDF generated: '
            || p_format

    )

    returning id into v_event_id;


    return v_event_id;

end;
$$;


revoke all
on function public.record_id_card_print_request(
    uuid,
    uuid,
    text
)
from public, anon, authenticated, service_role;


grant execute
on function public.record_id_card_print_request(
    uuid,
    uuid,
    text
)
to service_role;


commit;