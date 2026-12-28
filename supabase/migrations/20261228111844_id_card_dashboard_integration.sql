begin;

-- =====================================================
-- 1. AUTHORIZED ID CARD DASHBOARD
-- =====================================================

create or replace function public.get_id_card_dashboard(
    p_state_id uuid default null,
    p_edition_id uuid default null,
    p_status text default null,
    p_search text default null,
    p_page integer default 1,
    p_page_size integer default 20
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_state_id uuid;
    v_role text;
    v_search text;
    v_offset integer;
    v_result jsonb;

begin

    if auth.uid() is null
        or not private.is_active_admin()
    then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    v_role :=
        private.current_admin_role()::text;

    if v_role is null
        or v_role not in (
            'SUPER_ADMIN',
            'NATIONAL_ADMIN',
            'STATE_ADMIN'
        )
    then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    -- Enforce state administrator jurisdiction.

    if v_role = 'STATE_ADMIN' then

        v_state_id :=
            private.current_admin_state_id();

        if v_state_id is null then
            raise exception 'Access denied'
                using errcode = '42501';
        end if;

        if p_state_id is not null
            and p_state_id <> v_state_id
        then
            raise exception 'Access denied'
                using errcode = '42501';
        end if;

    else
        v_state_id := p_state_id;
    end if;

    if v_state_id is not null
        and not private.can_access_id_cards(
            v_state_id
        )
    then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    -- Validate pagination.

    if p_page is null
        or p_page not between 1 and 10000
        or p_page_size is null
        or p_page_size not between 1 and 100
    then
        raise exception 'Invalid pagination'
            using errcode = '22023';
    end if;

    if p_status is not null
        and p_status not in (
            'ACTIVE',
            'REVOKED',
            'SUPERSEDED',
            'EXPIRED'
        )
    then
        raise exception 'Invalid card status'
            using errcode = '22023';
    end if;

    v_search :=
        nullif(btrim(p_search), '');

    if v_search is not null
        and char_length(v_search) > 100
    then
        raise exception 'Invalid search'
            using errcode = '22023';
    end if;

    v_offset :=
        (p_page - 1) * p_page_size;

    with scoped_cards as (

        select
            card.id as card_id,

            card.card_number,

            card.participant_id,

            participant.registration_id,

            concat_ws(
                ' ',
                participant.surname,
                participant.first_name,
                nullif(
                    participant.other_names,
                    ''
                )
            ) as participant_name,

            card.state_id,

            state.name as state_name,

            school.name as school_name,

            card.edition_id,

            edition.name as edition_name,

            card.version,

            case
                when card.status = 'ACTIVE'
                and card.expires_at <= now()
                then 'EXPIRED'
                else card.status::text
            end as effective_status,

            card.issued_at,

            card.expires_at,

            card.invalidated_at,

            card.invalidation_reason

        from public.participant_id_cards
            as card

        join public.participants
            as participant

            on participant.id =
                card.participant_id

            and participant.state_id =
                card.state_id

            and participant.edition_id =
                card.edition_id

        join public.states as state

            on state.id =
                card.state_id

        join public.schools as school

            on school.id =
                participant.school_id

            and school.state_id =
                card.state_id

        join public.championship_editions
            as edition

            on edition.id =
                card.edition_id

        where (
            v_state_id is null

            or card.state_id =
                v_state_id
        )

        and (
            p_edition_id is null

            or card.edition_id =
                p_edition_id
        )

        and private.can_access_id_cards(
            card.state_id
        )

    ),

    filtered_cards as (

        select *

        from scoped_cards

        where (
            p_status is null

            or effective_status =
                p_status
        )

        and (
            v_search is null

            or strpos(
                lower(card_number),
                lower(v_search)
            ) > 0

            or strpos(
                lower(registration_id),
                lower(v_search)
            ) > 0

            or strpos(
                lower(participant_name),
                lower(v_search)
            ) > 0
        )

    ),

    paginated_cards as (

        select *

        from filtered_cards

        order by
            issued_at desc,
            card_id desc

        limit p_page_size

        offset v_offset

    )

    select jsonb_build_object(

        'summary',

        (
            select jsonb_build_object(
                'totalCards',
                count(*),

                'activeCards',
                count(*) filter (
                    where effective_status =
                        'ACTIVE'
                ),

                'revokedCards',
                count(*) filter (
                    where effective_status =
                        'REVOKED'
                ),

                'supersededCards',
                count(*) filter (
                    where effective_status =
                        'SUPERSEDED'
                ),

                'expiredCards',
                count(*) filter (
                    where effective_status =
                        'EXPIRED'
                )
            )

            from scoped_cards
        ),

        'total',

        (
            select count(*)
            from filtered_cards
        ),

        'page',
        p_page,

        'pageSize',
        p_page_size,

        'cards',

        (
            select coalesce(
                jsonb_agg(
                    jsonb_build_object(
                        'cardId',
                        card_id,

                        'cardNumber',
                        card_number,

                        'participantId',
                        participant_id,

                        'registrationId',
                        registration_id,

                        'participantName',
                        participant_name,

                        'stateId',
                        state_id,

                        'stateName',
                        state_name,

                        'schoolName',
                        school_name,

                        'editionId',
                        edition_id,

                        'editionName',
                        edition_name,

                        'version',
                        version,

                        'status',
                        effective_status,

                        'issuedAt',
                        issued_at,

                        'expiresAt',
                        expires_at,

                        'invalidatedAt',
                        invalidated_at,

                        'invalidationReason',
                        invalidation_reason
                    )

                    order by
                        issued_at desc,
                        card_id desc
                ),

                '[]'::jsonb
            )

            from paginated_cards
        )
    )

    into v_result;

    return v_result;

end;
$$;

revoke all
    on function public.get_id_card_dashboard(
        uuid,
        uuid,
        text,
        text,
        integer,
        integer
    )
    from public, anon, authenticated, service_role;

grant execute
    on function public.get_id_card_dashboard(
        uuid,
        uuid,
        text,
        text,
        integer,
        integer
    )
    to authenticated;


-- =====================================================
-- 2. DASHBOARD FILTER OPTIONS
-- =====================================================

create or replace function public.get_id_card_dashboard_options()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin

    if auth.uid() is null
        or not private.is_active_admin()
    then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    if coalesce(
        private.current_admin_role()::text,
        ''
    ) not in (
        'SUPER_ADMIN',
        'NATIONAL_ADMIN',
        'STATE_ADMIN'
    )
    then
        raise exception 'Access denied'
            using errcode = '42501';
    end if;

    return jsonb_build_object(

        'states',

        (
            select coalesce(
                jsonb_agg(
                    jsonb_build_object(
                        'id', state.id,
                        'name', state.name
                    )
                    order by state.name
                ),

                '[]'::jsonb
            )

            from public.states as state

            where private.can_access_id_cards(
                state.id
            )
        ),

        'editions',

        (
            select coalesce(
                jsonb_agg(
                    jsonb_build_object(
                        'id', edition.id,
                        'name', edition.name,
                        'year', edition.year
                    )
                    order by edition.year desc
                ),

                '[]'::jsonb
            )

            from public.championship_editions
                as edition
        )
    );

end;
$$;

revoke all
    on function public.get_id_card_dashboard_options()
    from public, anon, authenticated, service_role;

grant execute
    on function public.get_id_card_dashboard_options()
    to authenticated;

commit;