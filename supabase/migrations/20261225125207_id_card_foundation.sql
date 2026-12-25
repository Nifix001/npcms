begin;

-- =====================================================
-- 1. ENUMS
-- =====================================================

create type public.id_card_status as enum (
    'ACTIVE',
    'REVOKED',
    'SUPERSEDED',
    'EXPIRED'
);

create type public.id_card_event_type as enum (
    'ISSUED',
    'REVOKED',
    'SUPERSEDED',
    'EXPIRED',
    'PRINT_REQUESTED'
);


-- =====================================================
-- 2. CARD NUMBER SEQUENCE
-- =====================================================

create sequence public.participant_id_card_number_seq
    as bigint
    start with 1
    increment by 1
    no cycle;

revoke all
on sequence public.participant_id_card_number_seq
from public, anon, authenticated;


-- =====================================================
-- 3. PARTICIPANT ID CARDS
-- =====================================================

create table public.participant_id_cards (
    id uuid primary key
        default gen_random_uuid(),

    participant_id uuid not null,

    state_id uuid not null
        references public.states(id)
        on delete restrict,

    edition_id uuid not null
        references public.championship_editions(id)
        on delete restrict,

    card_number text not null,

    version integer not null
        default 1,

    status public.id_card_status not null
        default 'ACTIVE',

    issued_by uuid not null
        references public.profiles(id)
        on delete restrict,

    issued_at timestamptz not null
        default now(),

    expires_at timestamptz not null,

    invalidated_at timestamptz,

    invalidated_by uuid
        references public.profiles(id)
        on delete restrict,

    invalidation_reason text,

    previous_card_id uuid,

    created_at timestamptz not null
        default now(),

    updated_at timestamptz not null
        default now(),

    constraint participant_id_cards_participant_fk
        foreign key (
            participant_id,
            state_id,
            edition_id
        )
        references public.participants (
            id,
            state_id,
            edition_id
        )
        on delete restrict,

    constraint participant_id_cards_number_unique
        unique (card_number),

    constraint participant_id_cards_version_unique
        unique (
            participant_id,
            edition_id,
            version
        ),

    constraint participant_id_cards_scope_unique
        unique (
            id,
            participant_id,
            state_id,
            edition_id
        ),

    constraint participant_id_cards_previous_fk
        foreign key (
            previous_card_id,
            participant_id,
            state_id,
            edition_id
        )
        references public.participant_id_cards (
            id,
            participant_id,
            state_id,
            edition_id
        )
        on delete restrict,

    constraint participant_id_cards_version_check
        check (version >= 1),

    constraint participant_id_cards_previous_check
        check (
            (
                version = 1
                and previous_card_id is null
            )
            or
            (
                version > 1
                and previous_card_id is not null
                and previous_card_id <> id
            )
        ),

    constraint participant_id_cards_number_check
        check (
            char_length(card_number)
            between 5 and 80
        ),

    constraint participant_id_cards_expiry_check
        check (expires_at > issued_at),

    constraint participant_id_cards_invalidation_check
        check (
            (
                status = 'ACTIVE'
                and invalidated_at is null
                and invalidated_by is null
                and invalidation_reason is null
            )
            or
            (
                status <> 'ACTIVE'
                and invalidated_at is not null
                and invalidated_at >= issued_at
                and invalidation_reason is not null
                and char_length(
                    btrim(invalidation_reason)
                ) between 1 and 500
            )
        )
);


-- =====================================================
-- 4. INDEXES
-- =====================================================

create unique index participant_id_cards_one_active_idx
on public.participant_id_cards (
    participant_id,
    edition_id
)
where status = 'ACTIVE';


create index participant_id_cards_state_edition_idx
on public.participant_id_cards (
    state_id,
    edition_id,
    status
);


create index participant_id_cards_participant_idx
on public.participant_id_cards (
    participant_id,
    issued_at desc
);


create index participant_id_cards_issued_by_idx
on public.participant_id_cards (
    issued_by,
    issued_at desc
);


create index participant_id_cards_expiry_idx
on public.participant_id_cards (
    expires_at
)
where status = 'ACTIVE';


create index participant_id_cards_history_idx
on public.participant_id_cards (
    issued_at desc,
    id desc
);


-- =====================================================
-- 5. CARD LIFECYCLE EVENTS
-- =====================================================

create table public.participant_id_card_events (
    id uuid primary key
        default gen_random_uuid(),

    card_id uuid not null,

    participant_id uuid not null,

    state_id uuid not null,

    edition_id uuid not null,

    event_type public.id_card_event_type not null,

    performed_by uuid
        references public.profiles(id)
        on delete restrict,

    reason text,

    created_at timestamptz not null
        default now(),

    constraint participant_id_card_events_card_fk
        foreign key (
            card_id,
            participant_id,
            state_id,
            edition_id
        )
        references public.participant_id_cards (
            id,
            participant_id,
            state_id,
            edition_id
        )
        on delete restrict,

    constraint participant_id_card_events_reason_check
        check (
            reason is null
            or char_length(btrim(reason))
                between 1 and 500
        )
);


create index participant_id_card_events_card_idx
on public.participant_id_card_events (
    card_id,
    created_at desc
);


create index participant_id_card_events_participant_idx
on public.participant_id_card_events (
    participant_id,
    created_at desc
);


create index participant_id_card_events_state_idx
on public.participant_id_card_events (
    state_id,
    edition_id,
    created_at desc
);


-- =====================================================
-- 6. UPDATED AT TRIGGER
-- =====================================================

create trigger participant_id_cards_set_updated_at
before update
on public.participant_id_cards
for each row
execute function public.set_updated_at();


-- =====================================================
-- 7. ID CARD AUTHORIZATION
-- =====================================================

create or replace function private.can_access_id_cards(
    p_state_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select
        auth.uid() is not null

        and coalesce(
            private.is_active_admin(),
            false
        )

        and p_state_id is not null

        and coalesce(
            private.can_access_state(p_state_id),
            false
        )

        and coalesce(
            private.current_admin_role()::text in (
                'SUPER_ADMIN',
                'NATIONAL_ADMIN',
                'STATE_ADMIN'
            ),
            false
        );
$$;


revoke all
on function private.can_access_id_cards(uuid)
from public, anon, authenticated;


grant execute
on function private.can_access_id_cards(uuid)
to authenticated;


-- =====================================================
-- 8. ROW LEVEL SECURITY
-- =====================================================

alter table public.participant_id_cards
enable row level security;

alter table public.participant_id_card_events
enable row level security;


revoke all
on table public.participant_id_cards
from public, anon, authenticated;


revoke all
on table public.participant_id_card_events
from public, anon, authenticated;


grant select
on table public.participant_id_cards
to authenticated;


grant select
on table public.participant_id_card_events
to authenticated;


create policy participant_id_cards_select_policy
on public.participant_id_cards
for select
to authenticated
using (
    private.can_access_id_cards(state_id)
);


create policy participant_id_card_events_select_policy
on public.participant_id_card_events
for select
to authenticated
using (
    private.can_access_id_cards(state_id)
);


-- =====================================================
-- 9. CARD RECORD GUARD
-- =====================================================

create or replace function private.guard_id_card_record()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_participant public.participants%rowtype;

    v_previous public.participant_id_cards%rowtype;

begin

    if tg_op = 'INSERT' then

        if new.status <> 'ACTIVE' then
            raise exception
                'New ID cards must be active'
                using errcode = '22023';
        end if;

        if new.expires_at <= now() then
            raise exception
                'ID card expiry must be in the future'
                using errcode = '22023';
        end if;

        -- Serialize issuance against participant changes.
        select *
        into v_participant
        from public.participants
        where id = new.participant_id
          and state_id = new.state_id
          and edition_id = new.edition_id
        for update;

        if not found then
            raise exception
                'Participant not found'
                using errcode = '23503';
        end if;

        if v_participant.deleted_at is not null then
            raise exception
                'Archived participants cannot receive ID cards'
                using errcode = '55000';
        end if;

        if v_participant.verification_status::text
            is distinct from 'VERIFIED'
        then
            raise exception
                'Participant must be verified'
                using errcode = '55000';
        end if;

        if new.previous_card_id is not null then

            select *
            into v_previous
            from public.participant_id_cards
            where id = new.previous_card_id
              and participant_id = new.participant_id
              and state_id = new.state_id
              and edition_id = new.edition_id;

            if not found then
                raise exception
                    'Previous ID card not found'
                    using errcode = '23503';
            end if;

            if v_previous.status = 'ACTIVE' then
                raise exception
                    'Previous ID card is still active'
                    using errcode = '55000';
            end if;

            if new.version <> v_previous.version + 1 then
                raise exception
                    'Invalid ID card version'
                    using errcode = '22023';
            end if;

        end if;

        return new;

    end if;


    -- Issued identity and scope cannot be changed.

    if new.id is distinct from old.id
        or new.participant_id
            is distinct from old.participant_id
        or new.state_id
            is distinct from old.state_id
        or new.edition_id
            is distinct from old.edition_id
        or new.card_number
            is distinct from old.card_number
        or new.version
            is distinct from old.version
        or new.issued_by
            is distinct from old.issued_by
        or new.issued_at
            is distinct from old.issued_at
        or new.expires_at
            is distinct from old.expires_at
        or new.previous_card_id
            is distinct from old.previous_card_id
        or new.created_at
            is distinct from old.created_at
    then

        raise exception
            'Issued ID card identity is immutable'
            using errcode = '55000';

    end if;


    -- Terminal card statuses cannot be reactivated.

    if old.status <> 'ACTIVE' then

        if new.status is distinct from old.status
            or new.invalidated_at
                is distinct from old.invalidated_at
            or new.invalidated_by
                is distinct from old.invalidated_by
            or new.invalidation_reason
                is distinct from old.invalidation_reason
        then

            raise exception
                'Invalidated ID cards cannot be modified or reactivated'
                using errcode = '55000';

        end if;

    end if;


    if new.status = 'EXPIRED'
        and old.status = 'ACTIVE'
        and old.expires_at > now()
    then

        raise exception
            'ID card has not expired'
            using errcode = '55000';

    end if;


    return new;

end;
$$;


revoke all
on function private.guard_id_card_record()
from public, anon, authenticated;


create trigger participant_id_cards_record_guard
before insert or update
on public.participant_id_cards
for each row
execute function private.guard_id_card_record();


-- =====================================================
-- 10. AUTOMATIC CARD EVENT RECORDING
-- =====================================================

create or replace function private.record_id_card_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_event_type public.id_card_event_type;

begin

    if tg_op = 'INSERT' then

        insert into public.participant_id_card_events (
            card_id,
            participant_id,
            state_id,
            edition_id,
            event_type,
            performed_by
        )
        values (
            new.id,
            new.participant_id,
            new.state_id,
            new.edition_id,
            'ISSUED',
            new.issued_by
        );

        return new;

    end if;


    if new.status is distinct from old.status then

        v_event_type :=
            case new.status
                when 'REVOKED'
                    then 'REVOKED'::public.id_card_event_type

                when 'SUPERSEDED'
                    then 'SUPERSEDED'::public.id_card_event_type

                when 'EXPIRED'
                    then 'EXPIRED'::public.id_card_event_type

                else null
            end;


        if v_event_type is not null then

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
                new.id,
                new.participant_id,
                new.state_id,
                new.edition_id,
                v_event_type,
                new.invalidated_by,
                new.invalidation_reason
            );

        end if;

    end if;


    return new;

end;
$$;


revoke all
on function private.record_id_card_event()
from public, anon, authenticated;


create trigger participant_id_cards_record_event
after insert or update
on public.participant_id_cards
for each row
execute function private.record_id_card_event();


-- =====================================================
-- 11. PROTECT HISTORICAL CARD EVENTS
-- =====================================================

create or replace function private.prevent_id_card_event_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin

    raise exception
        'ID card lifecycle events are immutable'
        using errcode = '55000';

end;
$$;


revoke all
on function private.prevent_id_card_event_mutation()
from public, anon, authenticated;


create trigger participant_id_card_events_immutable
before update or delete
on public.participant_id_card_events
for each row
execute function private.prevent_id_card_event_mutation();


-- =====================================================
-- 12. AUTOMATIC INVALIDATION
-- =====================================================

create or replace function private.invalidate_participant_id_cards()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_reason text;

    v_actor_id uuid;

begin

    if new.deleted_at is not null then

        v_reason := 'Participant archived';

    elsif new.verification_status::text
        is distinct from 'VERIFIED'
    then

        v_reason := 'Participant verification no longer valid';

    elsif new.surname is distinct from old.surname
        or new.first_name is distinct from old.first_name
        or new.other_names is distinct from old.other_names
        or new.date_of_birth is distinct from old.date_of_birth
        or new.gender is distinct from old.gender
        or new.school_id is distinct from old.school_id
        or new.registration_id
            is distinct from old.registration_id
        or new.biometric_status
            is distinct from old.biometric_status
    then

        v_reason := 'Material participant information changed';

    else

        return new;

    end if;


    select id
    into v_actor_id
    from public.profiles
    where id = auth.uid();


    update public.participant_id_cards
    set
        status = 'REVOKED',

        invalidated_at = now(),

        invalidated_by = v_actor_id,

        invalidation_reason = v_reason

    where participant_id = new.id
      and edition_id = new.edition_id
      and status = 'ACTIVE';


    return new;

end;
$$;


revoke all
on function private.invalidate_participant_id_cards()
from public, anon, authenticated;


create trigger participants_invalidate_id_cards
after update of
    verification_status,
    deleted_at,
    surname,
    first_name,
    other_names,
    date_of_birth,
    gender,
    school_id,
    registration_id,
    biometric_status
on public.participants
for each row
execute function private.invalidate_participant_id_cards();


-- =====================================================
-- 13. CARD NUMBER GENERATOR
-- =====================================================

create or replace function private.generate_id_card_number(
    p_edition_year integer
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_sequence bigint;

    v_serial text;

begin

    if p_edition_year is null
        or p_edition_year < 2000
        or p_edition_year > 9999
    then

        raise exception
            'Invalid championship year'
            using errcode = '22023';

    end if;


    v_sequence := nextval(
        'public.participant_id_card_number_seq'::regclass
    );

    v_serial := v_sequence::text;


    return
        'NPCMS-ID-'
        || p_edition_year::text
        || '-'
        || lpad(
            v_serial,
            greatest(8, length(v_serial)),
            '0'
        );

end;
$$;


revoke all
on function private.generate_id_card_number(integer)
from public, anon, authenticated;


commit;