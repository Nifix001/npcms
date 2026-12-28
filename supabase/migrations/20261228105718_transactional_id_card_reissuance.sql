begin;

-- =====================================================
-- 1. REISSUANCE REQUEST IDEMPOTENCY
-- =====================================================

create table private.id_card_reissuance_requests (
    actor_id uuid not null
        references public.profiles(id)
        on delete restrict,

    request_id uuid not null,

    previous_card_id uuid not null
        references public.participant_id_cards(id)
        on delete restrict,

    replacement_card_id uuid not null
        references public.participant_id_cards(id)
        on delete restrict,

    reason text not null,

    created_at timestamptz not null
        default now(),

    primary key (
        actor_id,
        request_id
    ),

    constraint id_card_reissuance_reason_check
        check (
            char_length(btrim(reason))
            between 1 and 500
        ),

    constraint id_card_reissuance_distinct_cards
        check (
            previous_card_id <>
            replacement_card_id
        )
);

alter table private.id_card_reissuance_requests
    enable row level security;

revoke all
    on private.id_card_reissuance_requests
    from public, anon, authenticated, service_role;

-- =====================================================
-- 2. PREVENT MULTIPLE SUCCESSORS
-- =====================================================

create unique index participant_id_cards_single_successor_idx
    on public.participant_id_cards (
        previous_card_id
    )
    where previous_card_id is not null;

-- =====================================================
-- 3. TRANSACTIONAL CARD REISSUANCE
-- =====================================================

create or replace function public.reissue_participant_id_card(
    p_actor_id uuid,
    p_request_id uuid,
    p_previous_card_id uuid,
    p_new_card_id uuid,
    p_reason text,
    p_token_hash text,
    p_encrypted_token text,
    p_key_version integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_participant public.participants%rowtype;

    v_previous public.participant_id_cards%rowtype;

    v_replacement public.participant_id_cards%rowtype;

    v_request private.id_card_reissuance_requests%rowtype;

    v_participant_id uuid;

    v_latest_card_id uuid;

    v_eligibility jsonb;

    v_edition_year integer;

    v_expires_at timestamptz;

    v_reason text;

    v_now timestamptz;

    v_reused boolean := false;

begin
    -- Validate request parameters.

    if p_actor_id is null
        or p_request_id is null
        or p_previous_card_id is null
        or p_new_card_id is null
        or p_previous_card_id = p_new_card_id
    then
        raise exception 'Invalid reissuance request'
            using errcode = '22023';
    end if;

    v_reason := btrim(p_reason);

    if v_reason is null
        or char_length(v_reason)
            not between 1 and 500
    then
        raise exception 'A valid replacement reason is required'
            using errcode = '22023';
    end if;

    -- Establish the authenticated actor context.
    -- This RPC is executable only by service_role.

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

    -- Serialize duplicate requests.

    perform pg_advisory_xact_lock(
        hashtextextended(
            'npcms:id-card-reissue:'
            || p_actor_id::text
            || ':'
            || p_request_id::text,
            0
        )
    );

    -- Resolve the participant before obtaining locks.

    select card.participant_id
    into v_participant_id
    from public.participant_id_cards as card
    where card.id = p_previous_card_id;

    if not found then
        raise exception 'Card not found'
            using errcode = '42501';
    end if;

    -- Always lock participant first.

    select *
    into v_participant
    from public.participants
    where id = v_participant_id
    for update;

    if not found then
        raise exception 'Participant not found'
            using errcode = '42501';
    end if;

    if not private.can_access_id_cards(
        v_participant.state_id
    ) then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    -- Lock the original card.

    select *
    into v_previous
    from public.participant_id_cards
    where id = p_previous_card_id
    and participant_id = v_participant.id
    and state_id = v_participant.state_id
    and edition_id = v_participant.edition_id
    for update;

    if not found then
        raise exception 'Card not found'
            using errcode = '42501';
    end if;

    -- Recheck current participant eligibility.

    v_eligibility :=
        private.evaluate_id_card_eligibility(
            v_participant.id
        );

    if coalesce(
        (v_eligibility ->> 'eligible')::boolean,
        false
    ) is not true then
        raise exception 'Participant is not eligible for card reissuance'
            using errcode = '55000';
    end if;

    -- Recover a previously successful request.

    select *
    into v_request
    from private.id_card_reissuance_requests
    where actor_id = p_actor_id
    and request_id = p_request_id;

    if found then

        if v_request.previous_card_id
            <> p_previous_card_id

            or v_request.reason
            <> v_reason
        then
            raise exception 'Request identifier already used'
                using errcode = '55000';
        end if;

        select *
        into v_replacement
        from public.participant_id_cards
        where id =
            v_request.replacement_card_id
        and participant_id =
            v_participant.id
        and state_id =
            v_participant.state_id
        and edition_id =
            v_participant.edition_id;

        if not found
            or v_replacement.status <> 'ACTIVE'
            or v_replacement.expires_at <= now()
        then
            raise exception 'Previous replacement is no longer active'
                using errcode = '55000';
        end if;

        if not exists (
            select 1
            from private.id_card_credentials
            where card_id = v_replacement.id
            and revoked_at is null
        ) then
            raise exception 'Replacement credential is unavailable'
                using errcode = '55000';
        end if;

        v_reused := true;

    else

        -- Only the latest card version may
        -- be used for a replacement request.

        select id
        into v_latest_card_id
        from public.participant_id_cards
        where participant_id =
            v_participant.id
        and edition_id =
            v_participant.edition_id
        order by version desc
        limit 1;

        if v_latest_card_id
            is distinct from v_previous.id
        then
            raise exception 'Only the latest card can be replaced'
                using errcode = '55000';
        end if;

        if v_previous.status = 'SUPERSEDED'
        then
            raise exception 'Card has already been replaced'
                using errcode = '55000';
        end if;

        -- Calculate replacement validity.

        v_expires_at :=
            private.get_id_card_expiration(
                v_participant.edition_id
            );

        v_now := clock_timestamp();

        if v_expires_at is null
            or v_expires_at <= v_now
        then
            raise exception 'Card validity period has ended'
                using errcode = '55000';
        end if;

        select year
        into v_edition_year
        from public.championship_editions
        where id =
            v_participant.edition_id;

        if not found then
            raise exception 'Championship edition not found'
                using errcode = '55000';
        end if;

        -- Invalidate the original active card.
        -- Existing triggers revoke its QR
        -- credential and record the event.

        if v_previous.status = 'ACTIVE'
        then

            if v_previous.expires_at <= v_now
            then

                update public.participant_id_cards
                set
                    status = 'EXPIRED',

                    invalidated_at = v_now,

                    invalidated_by = p_actor_id,

                    invalidation_reason =
                        'Card validity period ended'

                where id = v_previous.id;

            else

                update public.participant_id_cards
                set
                    status = 'SUPERSEDED',

                    invalidated_at = v_now,

                    invalidated_by = p_actor_id,

                    invalidation_reason = v_reason

                where id = v_previous.id;

            end if;

        end if;

        -- Already revoked or expired cards retain
        -- their original terminal status.

        -- Create the next card version.

        insert into public.participant_id_cards (
            id,
            participant_id,
            state_id,
            edition_id,
            card_number,
            version,
            status,
            issued_by,
            issued_at,
            expires_at,
            previous_card_id
        )
        values (
            p_new_card_id,

            v_participant.id,

            v_participant.state_id,

            v_participant.edition_id,

            private.generate_id_card_number(
                v_edition_year
            ),

            v_previous.version + 1,

            'ACTIVE',

            p_actor_id,

            v_now,

            v_expires_at,

            v_previous.id
        )
        returning *
        into v_replacement;

        -- Attach a completely new QR credential.

        perform private.create_id_card_credential(
            v_replacement.id,
            p_token_hash,
            p_encrypted_token,
            p_key_version
        );

        -- Record the replacement request.

        insert into private.id_card_reissuance_requests (
            actor_id,
            request_id,
            previous_card_id,
            replacement_card_id,
            reason
        )
        values (
            p_actor_id,
            p_request_id,
            v_previous.id,
            v_replacement.id,
            v_reason
        );

    end if;

    return jsonb_build_object(
        'cardId',
        v_replacement.id,

        'cardNumber',
        v_replacement.card_number,

        'participantId',
        v_replacement.participant_id,

        'previousCardId',
        v_previous.id,

        'version',
        v_replacement.version,

        'status',
        v_replacement.status,

        'issuedAt',
        v_replacement.issued_at,

        'expiresAt',
        v_replacement.expires_at,

        'reused',
        v_reused
    );

end;
$$;

revoke all
    on function public.reissue_participant_id_card(
        uuid,
        uuid,
        uuid,
        uuid,
        text,
        text,
        text,
        integer
    )
    from public, anon, authenticated, service_role;

grant execute
    on function public.reissue_participant_id_card(
        uuid,
        uuid,
        uuid,
        uuid,
        text,
        text,
        text,
        integer
    )
    to service_role;

-- =====================================================
-- 4. PARTICIPANT CARD LIFECYCLE HISTORY
-- =====================================================

create or replace function public.get_participant_id_card_lifecycle(
    p_participant_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_participant public.participants%rowtype;

    v_cards jsonb;

    v_total bigint;

begin
    select *
    into v_participant
    from public.participants
    where id = p_participant_id;

    if not found then
        raise exception 'Participant not found'
            using errcode = '42501';
    end if;

    if not private.can_access_id_cards(
        v_participant.state_id
    ) then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    select count(*)
    into v_total
    from public.participant_id_cards
    where participant_id =
        v_participant.id
    and state_id =
        v_participant.state_id
    and edition_id =
        v_participant.edition_id;

    select coalesce(
        jsonb_agg(
            card_data
            order by version desc
        ),
        '[]'::jsonb
    )
    into v_cards
    from (
        select
            card.version,

            jsonb_build_object(
                'cardId',
                card.id,

                'cardNumber',
                card.card_number,

                'version',
                card.version,

                'status',
                case
                    when card.status = 'ACTIVE'
                    and card.expires_at <= now()
                    then 'EXPIRED'
                    else card.status::text
                end,

                'issuedAt',
                card.issued_at,

                'expiresAt',
                card.expires_at,

                'issuedBy',
                card.issued_by,

                'invalidatedAt',
                card.invalidated_at,

                'invalidatedBy',
                card.invalidated_by,

                'invalidationReason',
                card.invalidation_reason,

                'previousCardId',
                card.previous_card_id,

                'replacementReason',
                (
                    select request.reason
                    from private.id_card_reissuance_requests
                        as request
                    where request.replacement_card_id =
                        card.id
                    limit 1
                ),

                'events',
                (
                    select coalesce(
                        jsonb_agg(
                            event_data
                            order by created_at desc,
                                event_id desc
                        ),
                        '[]'::jsonb
                    )
                    from (
                        select
                            event.created_at,

                            event.id as event_id,

                            jsonb_build_object(
                                'eventId',
                                event.id,

                                'eventType',
                                event.event_type,

                                'performedBy',
                                event.performed_by,

                                'reason',
                                event.reason,

                                'createdAt',
                                event.created_at
                            ) as event_data

                        from public.participant_id_card_events
                            as event

                        where event.card_id =
                            card.id

                        and event.participant_id =
                            card.participant_id

                        and event.state_id =
                            card.state_id

                        and event.edition_id =
                            card.edition_id

                        order by
                            event.created_at desc,
                            event.id desc

                        limit 100
                    ) as recent_events
                )
            ) as card_data

        from public.participant_id_cards
            as card

        where card.participant_id =
            v_participant.id

        and card.state_id =
            v_participant.state_id

        and card.edition_id =
            v_participant.edition_id

        order by card.version desc

        limit 50

    ) as card_history;

    return jsonb_build_object(
        'participantId',
        v_participant.id,

        'stateId',
        v_participant.state_id,

        'editionId',
        v_participant.edition_id,

        'totalCards',
        v_total,

        'cards',
        v_cards
    );

end;
$$;

revoke all
    on function public.get_participant_id_card_lifecycle(uuid)
    from public, anon, authenticated, service_role;

grant execute
    on function public.get_participant_id_card_lifecycle(uuid)
    to authenticated;

commit;