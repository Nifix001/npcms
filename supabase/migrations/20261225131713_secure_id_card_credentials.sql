begin;

-- =====================================================
-- 1. PRIVATE QR CREDENTIAL STORAGE
-- =====================================================

create table private.id_card_credentials (
    card_id uuid primary key
        references public.participant_id_cards(id)
        on delete restrict,

    token_hash text not null unique,

    encrypted_token text not null,

    key_version integer not null default 1,

    created_at timestamptz not null default now(),

    revoked_at timestamptz,

    constraint id_card_credentials_hash_check
        check (
            token_hash ~ '^[a-f0-9]{64}$'
        ),

    constraint id_card_credentials_encryption_check
        check (
            char_length(encrypted_token)
                between 40 and 1024

            and encrypted_token ~
                '^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$'
        ),

    constraint id_card_credentials_key_version_check
        check (key_version >= 1),

    constraint id_card_credentials_revocation_check
        check (
            revoked_at is null
            or revoked_at >= created_at
        )
);


alter table private.id_card_credentials
enable row level security;


revoke all
on table private.id_card_credentials
from public, anon, authenticated, service_role;


-- =====================================================
-- 2. PROTECT CREDENTIAL RECORDS
-- =====================================================

create or replace function private.guard_id_card_credential()
returns trigger
language plpgsql
set search_path = ''
as $$
begin

    if tg_op = 'DELETE' then

        raise exception
            'ID card credentials cannot be deleted'
            using errcode = '55000';

    end if;


    if new.card_id is distinct from old.card_id

        or new.token_hash
            is distinct from old.token_hash

        or new.encrypted_token
            is distinct from old.encrypted_token

        or new.key_version
            is distinct from old.key_version

        or new.created_at
            is distinct from old.created_at

    then

        raise exception
            'ID card credentials are immutable'
            using errcode = '55000';

    end if;


    if old.revoked_at is not null

        and new.revoked_at
            is distinct from old.revoked_at

    then

        raise exception
            'Revoked credentials cannot be reactivated'
            using errcode = '55000';

    end if;


    return new;

end;
$$;


revoke all
on function private.guard_id_card_credential()
from public, anon, authenticated;


create trigger id_card_credentials_guard
before update or delete
on private.id_card_credentials
for each row
execute function private.guard_id_card_credential();


-- =====================================================
-- 3. AUTOMATIC CREDENTIAL REVOCATION
-- =====================================================

create or replace function private.revoke_id_card_credential()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

    if old.status = 'ACTIVE'
        and new.status <> 'ACTIVE'
    then

        update private.id_card_credentials
        set revoked_at = greatest(
            now(),
            created_at
        )
        where card_id = new.id
          and revoked_at is null;

    end if;


    return new;

end;
$$;


revoke all
on function private.revoke_id_card_credential()
from public, anon, authenticated;


create trigger participant_id_cards_revoke_credential
after update of status
on public.participant_id_cards
for each row
execute function private.revoke_id_card_credential();


-- =====================================================
-- 4. INTERNAL CREDENTIAL CREATION FUNCTION
-- =====================================================

create or replace function private.create_id_card_credential(
    p_card_id uuid,

    p_token_hash text,

    p_encrypted_token text,

    p_key_version integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare

    v_card public.participant_id_cards%rowtype;

begin

    select *
    into v_card
    from public.participant_id_cards
    where id = p_card_id
    for update;


    if not found then

        raise exception
            'ID card not found'
            using errcode = 'P0002';

    end if;


    if v_card.status <> 'ACTIVE'

        or v_card.expires_at <= now()

    then

        raise exception
            'ID card is not active'
            using errcode = '55000';

    end if;


    if p_key_version is distinct from 1 then

        raise exception
            'Unsupported credential key version'
            using errcode = '22023';

    end if;


    insert into private.id_card_credentials (
        card_id,

        token_hash,

        encrypted_token,

        key_version
    )
    values (
        p_card_id,

        p_token_hash,

        p_encrypted_token,

        p_key_version
    );

end;
$$;


revoke all
on function private.create_id_card_credential(
    uuid,
    text,
    text,
    integer
)
from public, anon, authenticated, service_role;


-- =====================================================
-- 5. REQUIRE ACTIVE CARDS TO HAVE CREDENTIALS
-- =====================================================

create or replace function private.require_id_card_credential()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

    if exists (
        select 1
        from public.participant_id_cards c
        where c.id = new.id
          and c.status = 'ACTIVE'
    )

    and not exists (
        select 1
        from private.id_card_credentials q
        where q.card_id = new.id
          and q.revoked_at is null
    )

    then

        raise exception
            'Active ID cards require a QR credential'
            using errcode = '55000';

    end if;


    return null;

end;
$$;


revoke all
on function private.require_id_card_credential()
from public, anon, authenticated;


create constraint trigger participant_id_cards_require_credential
after insert or update
on public.participant_id_cards
deferrable initially deferred
for each row
execute function private.require_id_card_credential();


-- =====================================================
-- 6. AUTHORIZED CREDENTIAL RETRIEVAL
-- =====================================================

create or replace function public.get_id_card_credential(
    p_card_id uuid,

    p_actor_id uuid
)
returns table (
    card_id uuid,

    token_hash text,

    encrypted_token text,

    key_version integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare

    v_card public.participant_id_cards%rowtype;

begin

    if p_actor_id is null then

        raise exception
            'Administrator authentication required'
            using errcode = '42501';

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


    select *
    into v_card
    from public.participant_id_cards c
    where c.id = p_card_id;


    if not found then

        raise exception
            'ID card not found'
            using errcode = 'P0002';

    end if;


    if not coalesce(
        private.can_access_id_cards(
            v_card.state_id
        ),
        false
    )
    then

        raise exception
            'ID card access denied'
            using errcode = '42501';

    end if;


    if v_card.status <> 'ACTIVE'

        or v_card.expires_at <= now()

    then

        raise exception
            'ID card is no longer valid'
            using errcode = '55000';

    end if;


    return query

    select
        q.card_id,

        q.token_hash,

        q.encrypted_token,

        q.key_version

    from private.id_card_credentials q

    join public.participants p
        on p.id = v_card.participant_id

    where q.card_id = p_card_id

      and q.revoked_at is null

      and p.deleted_at is null

      and p.verification_status::text = 'VERIFIED';

end;
$$;


revoke all
on function public.get_id_card_credential(
    uuid,
    uuid
)
from public, anon, authenticated;


grant execute
on function public.get_id_card_credential(
    uuid,
    uuid
)
to service_role;


-- =====================================================
-- 7. MINIMAL-DISCLOSURE VERIFICATION LOOKUP
-- =====================================================

create or replace function public.verify_id_card_credential(
    p_token_hash text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (

        select 1

        from private.id_card_credentials q

        join public.participant_id_cards c
            on c.id = q.card_id

        join public.participants p
            on p.id = c.participant_id

           and p.state_id = c.state_id

           and p.edition_id = c.edition_id

        where p_token_hash ~ '^[a-f0-9]{64}$'

          and q.token_hash = p_token_hash

          and q.revoked_at is null

          and c.status = 'ACTIVE'

          and c.expires_at > now()

          and p.deleted_at is null

          and p.verification_status::text = 'VERIFIED'

    );
$$;


revoke all
on function public.verify_id_card_credential(text)
from public, anon, authenticated;


grant execute
on function public.verify_id_card_credential(text)
to service_role;


-- =====================================================
-- 8. TRANSACTIONAL CARD REVOCATION
-- =====================================================

create or replace function public.revoke_participant_id_card(
    p_card_id uuid,

    p_actor_id uuid,

    p_reason text
)
returns public.participant_id_cards
language plpgsql
security definer
set search_path = ''
as $$
declare

    v_card public.participant_id_cards%rowtype;

begin

    if p_actor_id is null then

        raise exception
            'Administrator authentication required'
            using errcode = '42501';

    end if;


    if p_reason is null

        or char_length(btrim(p_reason))
            not between 1 and 500

    then

        raise exception
            'A valid revocation reason is required'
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


    select *
    into v_card
    from public.participant_id_cards
    where id = p_card_id
    for update;


    if not found then

        raise exception
            'ID card not found'
            using errcode = 'P0002';

    end if;


    if not coalesce(
        private.can_access_id_cards(
            v_card.state_id
        ),
        false
    )
    then

        raise exception
            'ID card access denied'
            using errcode = '42501';

    end if;


    -- Repeated revocation is idempotent.

    if v_card.status = 'REVOKED' then

        return v_card;

    end if;


    if v_card.status <> 'ACTIVE' then

        raise exception
            'Only active ID cards can be revoked'
            using errcode = '55000';

    end if;


    if v_card.expires_at <= now() then

        update public.participant_id_cards
        set
            status = 'EXPIRED',

            invalidated_at = now(),

            invalidated_by = p_actor_id,

            invalidation_reason =
                'Card validity period ended'

        where id = p_card_id

        returning * into v_card;


        return v_card;

    end if;


    update public.participant_id_cards
    set
        status = 'REVOKED',

        invalidated_at = now(),

        invalidated_by = p_actor_id,

        invalidation_reason = btrim(p_reason)

    where id = p_card_id

    returning * into v_card;


    return v_card;

end;
$$;


revoke all
on function public.revoke_participant_id_card(
    uuid,
    uuid,
    text
)
from public, anon, authenticated;


grant execute
on function public.revoke_participant_id_card(
    uuid,
    uuid,
    text
)
to service_role;


-- =====================================================
-- 9. EXPIRED CARD RECONCILIATION
-- =====================================================

create or replace function public.expire_participant_id_cards()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare

    v_count integer;

begin

    update public.participant_id_cards
    set
        status = 'EXPIRED',

        invalidated_at = now(),

        invalidated_by = null,

        invalidation_reason =
            'Card validity period ended'

    where status = 'ACTIVE'

      and expires_at <= now();


    get diagnostics v_count = row_count;


    return v_count;

end;
$$;


revoke all
on function public.expire_participant_id_cards()
from public, anon, authenticated;


grant execute
on function public.expire_participant_id_cards()
to service_role;


commit;