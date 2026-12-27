begin;

-- =====================================================
-- 1. ISSUANCE REQUEST IDEMPOTENCY
-- =====================================================

create table private.id_card_issuance_requests (
    actor_id uuid not null
        references public.profiles(id)
        on delete restrict,

    request_id uuid not null,

    participant_id uuid not null
        references public.participants(id)
        on delete restrict,

    card_id uuid not null
        references public.participant_id_cards(id)
        on delete restrict,

    created_at timestamptz not null
        default now(),

    primary key (
        actor_id,
        request_id
    )
);

alter table private.id_card_issuance_requests
enable row level security;

revoke all
on table private.id_card_issuance_requests
from public, anon, authenticated, service_role;


-- =====================================================
-- 2. CARD EXPIRATION POLICY
-- =====================================================

create or replace function private.get_id_card_expiration(
    p_edition_id uuid
)
returns timestamptz
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_year integer;

begin

    select e.year
    into v_year
    from public.championship_editions e
    where e.id = p_edition_id;

    if not found
        or v_year is null
        or v_year < 2000
        or v_year > 9998
    then
        raise exception
            'Invalid championship edition'
            using errcode = '22023';
    end if;

    return make_timestamptz(
        v_year + 1,
        1,
        1,
        0,
        0,
        0,
        'Africa/Lagos'
    );

end;
$$;

revoke all
on function private.get_id_card_expiration(uuid)
from public, anon, authenticated, service_role;


-- =====================================================
-- 3. INTERNAL ELIGIBILITY EVALUATION
-- =====================================================

create or replace function private.evaluate_id_card_eligibility(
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

    v_expiration timestamptz;

    v_verified boolean := false;

    v_photo_ready boolean := false;

    v_form_ready boolean := false;

    v_biometrics_ready boolean := false;

    v_exemption_ready boolean := false;

    v_sports_ready boolean := false;

    v_edition_ready boolean := false;

    v_active_card_id uuid;

    v_hardware_thumb_count integer := 0;

begin

    select *
    into v_participant
    from public.participants
    where id = p_participant_id;

    if not found then

        raise exception
            'Participant not found'
            using errcode = 'P0002';

    end if;


    v_verified :=
        v_participant.verification_status::text = 'VERIFIED'

        and v_participant.verified_at is not null

        and v_participant.verified_by is not null;


    -- Passport photograph.

    select exists (

        select 1

        from public.participant_documents d

        where d.participant_id = v_participant.id

          and d.state_id = v_participant.state_id

          and d.document_type::text = 'PASSPORT_PHOTO'

          and d.bucket_id = 'participant-photos'

          and d.upload_status = 'READY'

          and d.is_current = true

          and d.storage_deleted_at is null

          and exists (
              select 1
              from storage.objects o
              where o.bucket_id = d.bucket_id
                and o.name = d.object_path
          )

    )
    into v_photo_ready;


    -- Signed registration form.

    select exists (

        select 1

        from public.participant_documents d

        where d.participant_id = v_participant.id

          and d.state_id = v_participant.state_id

          and d.document_type::text =
              'SIGNED_REGISTRATION_FORM'

          and d.bucket_id = 'participant-documents'

          and d.upload_status = 'READY'

          and d.is_current = true

          and d.storage_deleted_at is null

          and exists (
              select 1
              from storage.objects o
              where o.bucket_id = d.bucket_id
                and o.name = d.object_path
          )

    )
    into v_form_ready;


    -- Require both successful hardware thumb captures.
    -- Simulated captures are deliberately excluded.

    select count(
        distinct c.thumb_position
    )
    into v_hardware_thumb_count

    from public.participant_biometric_enrollments e

    join public.participant_biometric_captures c
        on c.enrollment_id = e.id
       and c.state_id = e.state_id

    where e.participant_id = v_participant.id

      and e.state_id = v_participant.state_id

      and e.archived_at is null

      and c.archived_at is null

      and c.is_current = true

      and c.capture_status = 'CAPTURED'

      and c.capture_source = 'HARDWARE'

      and c.thumb_position in (
          'LEFT',
          'RIGHT'
      );


    v_biometrics_ready :=

        v_participant.biometric_status::text = 'ENROLLED'

        and v_hardware_thumb_count = 2;


    -- Approved biometric exemption.

    select exists (

        select 1

        from public.participant_biometric_exemptions x

        where x.participant_id = v_participant.id

          and x.state_id = v_participant.state_id

          and x.status = 'APPROVED'

          and exists (

              select 1

              from public.participant_documents d

              where d.participant_id = v_participant.id

                and d.state_id = v_participant.state_id

                and d.document_type::text =
                    'BIOMETRIC_EXEMPTION_EVIDENCE'

                and d.bucket_id =
                    'participant-exemption-evidence'

                and d.upload_status = 'READY'

                and d.is_current = true

                and d.storage_deleted_at is null

                and exists (
                    select 1
                    from storage.objects o
                    where o.bucket_id = d.bucket_id
                      and o.name = d.object_path
                )

          )

    )
    into v_exemption_ready;


    v_exemption_ready :=

        v_exemption_ready

        and v_participant.biometric_status::text =
            'EXEMPTED';


    -- At least one registered sport.

    select exists (

        select 1

        from public.participant_sport_entries s

        where s.participant_id = v_participant.id

          and s.state_id = v_participant.state_id

          and s.edition_id = v_participant.edition_id

    )
    into v_sports_ready;


    -- Edition expiration.

    v_expiration :=
        private.get_id_card_expiration(
            v_participant.edition_id
        );

    v_edition_ready :=
        v_expiration > now();


    -- Existing valid card.

    select c.id

    into v_active_card_id

    from public.participant_id_cards c

    join private.id_card_credentials q
        on q.card_id = c.id

    where c.participant_id = v_participant.id

      and c.edition_id = v_participant.edition_id

      and c.status = 'ACTIVE'

      and c.expires_at > now()

      and q.revoked_at is null;


    return jsonb_build_object(

        'participantId',
        v_participant.id,

        'stateId',
        v_participant.state_id,

        'editionId',
        v_participant.edition_id,

        'eligible',

            v_participant.deleted_at is null

            and v_verified

            and v_photo_ready

            and v_form_ready

            and (
                v_biometrics_ready
                or v_exemption_ready
            )

            and v_sports_ready

            and v_edition_ready,

        'checks',

        jsonb_build_object(

            'registrationActive',
            v_participant.deleted_at is null,

            'verified',
            v_verified,

            'passportPhoto',
            v_photo_ready,

            'signedRegistrationForm',
            v_form_ready,

            'biometrics',
            v_biometrics_ready
                or v_exemption_ready,

            'sportsRegistration',
            v_sports_ready,

            'editionValid',
            v_edition_ready

        ),

        'biometricBasis',

        case

            when v_biometrics_ready
                then 'HARDWARE'

            when v_exemption_ready
                then 'APPROVED_EXEMPTION'

            else 'INCOMPLETE'

        end,

        'existingCardId',
        v_active_card_id,

        'expiresAt',
        v_expiration

    );

end;
$$;

revoke all
on function private.evaluate_id_card_eligibility(uuid)
from public, anon, authenticated, service_role;


-- =====================================================
-- 4. AUTHORIZED ELIGIBILITY RPC
-- =====================================================

create or replace function public.get_id_card_eligibility(
    p_participant_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare

    v_state_id uuid;

begin

    select p.state_id
    into v_state_id
    from public.participants p
    where p.id = p_participant_id;

    if not found

        or not coalesce(
            private.can_access_id_cards(v_state_id),
            false
        )

    then

        raise exception
            'Participant not found or access denied'
            using errcode = '42501';

    end if;


    return private.evaluate_id_card_eligibility(
        p_participant_id
    );

end;
$$;

revoke all
on function public.get_id_card_eligibility(uuid)
from public, anon, authenticated;

grant execute
on function public.get_id_card_eligibility(uuid)
to authenticated;


-- =====================================================
-- 5. ATOMIC ID CARD ISSUANCE
-- =====================================================

create or replace function public.issue_participant_id_card(
    p_actor_id uuid,

    p_request_id uuid,

    p_participant_id uuid,

    p_card_id uuid,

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

    v_card public.participant_id_cards%rowtype;

    v_previous public.participant_id_cards%rowtype;

    v_request private.id_card_issuance_requests%rowtype;

    v_eligibility jsonb;

    v_expiration timestamptz;

    v_edition_year integer;

    v_version integer;

    v_previous_card_id uuid;

begin

    if p_actor_id is null

        or p_request_id is null

        or p_participant_id is null

        or p_card_id is null

    then

        raise exception
            'Invalid issuance request'
            using errcode = '22023';

    end if;


    -- Trusted server resolves the authenticated actor.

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


    -- Serialize retries using the same request identifier.

    perform pg_advisory_xact_lock(

        hashtextextended(

            'npcms-id-card:'

            || p_actor_id::text

            || ':'

            || p_request_id::text,

            0

        )

    );


    -- Always lock participant before card records.

    select *

    into v_participant

    from public.participants

    where id = p_participant_id

    for update;


    if not found

        or not coalesce(

            private.can_access_id_cards(
                v_participant.state_id
            ),

            false

        )

    then

        raise exception
            'Participant not found or access denied'
            using errcode = '42501';

    end if;


    -- Recheck eligibility inside the transaction.
    -- Never trust the earlier frontend preview.

    v_eligibility :=
        private.evaluate_id_card_eligibility(
            p_participant_id
        );


    if not coalesce(

        (v_eligibility ->> 'eligible')::boolean,

        false

    )
    then

        raise exception
            'Participant does not meet ID card eligibility requirements'
            using errcode = '55000';

    end if;


    -- Recover an already completed request.

    select *

    into v_request

    from private.id_card_issuance_requests

    where actor_id = p_actor_id

      and request_id = p_request_id;


    if found then

        if v_request.participant_id
            is distinct from p_participant_id
        then

            raise exception
                'Issuance request identifier has already been used'
                using errcode = '23505';

        end if;


        select *

        into v_card

        from public.participant_id_cards

        where id = v_request.card_id

        for update;


        if v_card.status <> 'ACTIVE'

            or v_card.expires_at <= now()

            or not exists (

                select 1

                from private.id_card_credentials q

                where q.card_id = v_card.id

                  and q.revoked_at is null

            )

        then

            raise exception
                'The previous issuance request refers to an invalidated card'
                using errcode = '55000';

        end if;


        return jsonb_build_object(

            'cardId', v_card.id,

            'cardNumber', v_card.card_number,

            'participantId', v_card.participant_id,

            'version', v_card.version,

            'status', v_card.status,

            'issuedAt', v_card.issued_at,

            'expiresAt', v_card.expires_at,

            'reused', true

        );

    end if;


    -- Reconcile expired cards for this participant.

    update public.participant_id_cards

    set

        status = 'EXPIRED',

        invalidated_at = now(),

        invalidated_by = null,

        invalidation_reason =
            'Card validity period ended'

    where participant_id = p_participant_id

      and edition_id = v_participant.edition_id

      and status = 'ACTIVE'

      and expires_at <= now();


    -- Reuse an existing valid card.

    select *

    into v_card

    from public.participant_id_cards

    where participant_id = p_participant_id

      and edition_id = v_participant.edition_id

      and status = 'ACTIVE'

      and expires_at > now()

    for update;


    if found then

        if not exists (

            select 1

            from private.id_card_credentials q

            where q.card_id = v_card.id

              and q.revoked_at is null

        )
        then

            raise exception
                'Existing card credential is unavailable'
                using errcode = '55000';

        end if;


        insert into private.id_card_issuance_requests (

            actor_id,

            request_id,

            participant_id,

            card_id

        )
        values (

            p_actor_id,

            p_request_id,

            p_participant_id,

            v_card.id

        );


        return jsonb_build_object(

            'cardId', v_card.id,

            'cardNumber', v_card.card_number,

            'participantId', v_card.participant_id,

            'version', v_card.version,

            'status', v_card.status,

            'issuedAt', v_card.issued_at,

            'expiresAt', v_card.expires_at,

            'reused', true

        );

    end if;


    -- Resolve previous card history.

    select *

    into v_previous

    from public.participant_id_cards

    where participant_id = p_participant_id

      and edition_id = v_participant.edition_id

    order by version desc

    limit 1

    for update;


    if found then

        -- Explicit reissuance is implemented in Phase 3.9.8.
        -- Normal issuance must not silently undo revocation.

        raise exception
            'A previous ID card exists. Use the reissuance workflow.'
            using errcode = '55000';

    end if;


    v_version := 1;

    v_previous_card_id := null;


    select e.year

    into v_edition_year

    from public.championship_editions e

    where e.id = v_participant.edition_id;


    v_expiration :=
        private.get_id_card_expiration(
            v_participant.edition_id
        );


    -- Create the official card record.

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

        p_card_id,

        v_participant.id,

        v_participant.state_id,

        v_participant.edition_id,

        private.generate_id_card_number(
            v_edition_year
        ),

        v_version,

        'ACTIVE',

        p_actor_id,

        now(),

        v_expiration,

        v_previous_card_id

    )

    returning * into v_card;


    -- Create the QR credential in the same transaction.

    perform private.create_id_card_credential(

        v_card.id,

        p_token_hash,

        p_encrypted_token,

        p_key_version

    );


    -- Persist the idempotency record.

    insert into private.id_card_issuance_requests (

        actor_id,

        request_id,

        participant_id,

        card_id

    )
    values (

        p_actor_id,

        p_request_id,

        p_participant_id,

        v_card.id

    );


    return jsonb_build_object(

        'cardId', v_card.id,

        'cardNumber', v_card.card_number,

        'participantId', v_card.participant_id,

        'version', v_card.version,

        'status', v_card.status,

        'issuedAt', v_card.issued_at,

        'expiresAt', v_card.expires_at,

        'reused', false

    );

end;
$$;


revoke all
on function public.issue_participant_id_card(
    uuid,
    uuid,
    uuid,
    uuid,
    text,
    text,
    integer
)
from public, anon, authenticated;

grant execute
on function public.issue_participant_id_card(
    uuid,
    uuid,
    uuid,
    uuid,
    text,
    text,
    integer
)
to service_role;


-- =====================================================
-- 6. MATERIAL RELATED RECORD INVALIDATION
-- =====================================================

create or replace function private.invalidate_cards_for_participant(
    p_participant_id uuid,

    p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare

    v_actor_id uuid;

begin

    -- Serialize with the issuance transaction.

    perform 1

    from public.participants

    where id = p_participant_id

    for update;


    select id

    into v_actor_id

    from public.profiles

    where id = auth.uid();


    update public.participant_id_cards

    set

        status = 'REVOKED',

        invalidated_at = now(),

        invalidated_by = v_actor_id,

        invalidation_reason = p_reason

    where participant_id = p_participant_id

      and status = 'ACTIVE';

end;
$$;


revoke all
on function private.invalidate_cards_for_participant(
    uuid,
    text
)
from public, anon, authenticated, service_role;


-- =====================================================
-- 7. SPORT ENTRY INVALIDATION
-- =====================================================

create or replace function private.invalidate_cards_on_sport_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

    if tg_op in ('UPDATE', 'DELETE') then

        perform private.invalidate_cards_for_participant(

            old.participant_id,

            'Participant sports registration changed'

        );

    end if;


    if tg_op = 'INSERT' then

        perform private.invalidate_cards_for_participant(

            new.participant_id,

            'Participant sports registration changed'

        );

    elsif tg_op = 'UPDATE'

        and new.participant_id
            is distinct from old.participant_id

    then

        perform private.invalidate_cards_for_participant(

            new.participant_id,

            'Participant sports registration changed'

        );

    end if;


    if tg_op = 'DELETE' then
        return old;
    end if;

    return new;

end;
$$;


revoke all
on function private.invalidate_cards_on_sport_change()
from public, anon, authenticated;


create trigger participant_sport_entries_invalidate_cards

after insert or update or delete

on public.participant_sport_entries

for each row

execute function private.invalidate_cards_on_sport_change();


-- =====================================================
-- 8. DOCUMENT INVALIDATION
-- =====================================================

create or replace function private.invalidate_cards_on_document_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare

    v_old_current boolean := false;

    v_new_current boolean := false;

begin

    if tg_op in ('UPDATE', 'DELETE') then

        v_old_current :=

            old.document_type::text in (

                'PASSPORT_PHOTO',

                'SIGNED_REGISTRATION_FORM',

                'BIOMETRIC_EXEMPTION_EVIDENCE'

            )

            and old.is_current

            and old.upload_status = 'READY'

            and old.storage_deleted_at is null;

    end if;


    if tg_op in ('INSERT', 'UPDATE') then

        v_new_current :=

            new.document_type::text in (

                'PASSPORT_PHOTO',

                'SIGNED_REGISTRATION_FORM',

                'BIOMETRIC_EXEMPTION_EVIDENCE'

            )

            and new.is_current

            and new.upload_status = 'READY'

            and new.storage_deleted_at is null;

    end if;


    if tg_op = 'UPDATE' then

        if v_old_current

            and v_new_current

            and new.participant_id = old.participant_id

            and new.object_path = old.object_path

            and new.document_type = old.document_type

        then

            return new;

        end if;

    end if;


    if v_old_current then

        perform private.invalidate_cards_for_participant(

            old.participant_id,

            'Participant registration evidence changed'

        );

    end if;


    if v_new_current then

        perform private.invalidate_cards_for_participant(

            new.participant_id,

            'Participant registration evidence changed'

        );

    end if;


    if tg_op = 'DELETE' then
        return old;
    end if;

    return new;

end;
$$;


revoke all
on function private.invalidate_cards_on_document_change()
from public, anon, authenticated;


create trigger participant_documents_invalidate_cards

after insert or update or delete

on public.participant_documents

for each row

execute function private.invalidate_cards_on_document_change();


-- =====================================================
-- 9. STRENGTHEN QR VERIFICATION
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

          and coalesce(

              (

                  private.evaluate_id_card_eligibility(
                      p.id
                  ) ->> 'eligible'

              )::boolean,

              false

          )

    );
$$;


revoke all
on function public.verify_id_card_credential(text)
from public, anon, authenticated;

grant execute
on function public.verify_id_card_credential(text)
to service_role;


commit;