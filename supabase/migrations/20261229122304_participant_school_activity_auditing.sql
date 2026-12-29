begin;

-- =====================================================
-- NPCMS PHASE 3.11.3
-- PARTICIPANT AND SCHOOL ACTIVITY AUDITING
-- =====================================================


-- =====================================================
-- 1. Verify required infrastructure
-- =====================================================

do $$
begin

    if to_regclass(
        'public.audit_logs'
    ) is null then

        raise exception
            'Centralized audit table is missing';

    end if;


    if to_regclass(
        'private.audit_event_definitions'
    ) is null then

        raise exception
            'Audit event registry is missing';

    end if;


    if to_regprocedure(
        'private.record_current_admin_audit_event(uuid,uuid,public.audit_module,text,public.audit_severity,uuid,text,uuid,text[],jsonb)'
    ) is null then

        raise exception
            'Transactional audit recorder is missing';

    end if;


    if (

        select count(*)

        from private.audit_event_definitions

        where is_active = true

        and action in (

            'PARTICIPANT_CREATED',

            'PARTICIPANT_UPDATED',

            'PARTICIPANT_ARCHIVED',

            'SCHOOL_CREATED',

            'SCHOOL_UPDATED',

            'SCHOOL_ARCHIVED'

        )

    ) <> 6 then

        raise exception
            'Required resource audit events are missing';

    end if;

end;
$$;


-- =====================================================
-- 2. Participant auditable field registry
-- =====================================================

create function private.participant_auditable_fields()

returns text[]

language sql

immutable

set search_path = ''

as $$
    select array[

        'admission_number',

        'date_of_birth',

        'email',

        'first_name',

        'gender',

        'hobbies',

        'nationality',

        'nickname',

        'other_names',

        'phone',

        'place_of_birth',

        'school_id',

        'surname',

        'year_admitted'

    ]::text[];
$$;


-- =====================================================
-- 3. School auditable field registry
-- =====================================================

create function private.school_auditable_fields()

returns text[]

language sql

immutable

set search_path = ''

as $$
    select array[

        'address',

        'contact_person',

        'email',

        'lga',

        'name',

        'phone',

        'principal_name',

        'school_type'

    ]::text[];
$$;


-- =====================================================
-- 4. Verify expected database columns
-- =====================================================

do $$
declare

    v_field text;

begin

    foreach v_field in array

        private.participant_auditable_fields()

    loop

        if not exists (

            select 1

            from information_schema.columns

            where table_schema = 'public'

            and table_name = 'participants'

            and column_name = v_field

        ) then

            raise exception
                'Missing participant audit column: %',
                v_field;

        end if;

    end loop;


    foreach v_field in array

        private.school_auditable_fields()

    loop

        if not exists (

            select 1

            from information_schema.columns

            where table_schema = 'public'

            and table_name = 'schools'

            and column_name = v_field

        ) then

            raise exception
                'Missing school audit column: %',
                v_field;

        end if;

    end loop;

end;
$$;


-- =====================================================
-- 5. Calculate changed field names
-- =====================================================

create function private.get_auditable_changed_fields(

    p_previous jsonb,

    p_current jsonb,

    p_allowed_fields text[]

)

returns text[]

language plpgsql

immutable

set search_path = ''

as $$
declare

    v_changed_fields text[];

begin

    if p_previous is null

        or p_current is null

        or p_allowed_fields is null

    then

        raise exception
            'Missing audit comparison parameters'

            using errcode = '22023';

    end if;


    if jsonb_typeof(p_previous) <> 'object'

        or jsonb_typeof(p_current) <> 'object'

    then

        raise exception
            'Audit comparison requires JSON objects'

            using errcode = '22023';

    end if;


    select coalesce(

        array_agg(

            distinct field_name

            order by field_name

        ),

        '{}'::text[]

    )

    into v_changed_fields

    from unnest(p_allowed_fields)

        as fields(field_name)

    where field_name is not null

    and (

        p_previous -> field_name

    ) is distinct from (

        p_current -> field_name

    );


    return v_changed_fields;

end;
$$;


-- =====================================================
-- 6. Validate audit field compatibility
-- =====================================================

do $$
begin

    if private.is_valid_audit_changed_fields(

        private.participant_auditable_fields()

    ) is distinct from true then

        raise exception
            'Participant fields are incompatible with the audit field validator';

    end if;


    if private.is_valid_audit_changed_fields(

        private.school_auditable_fields()

    ) is distinct from true then

        raise exception
            'School fields are incompatible with the audit field validator';

    end if;

end;
$$;


-- =====================================================
-- 7. Resolve optional audit request correlation ID
-- =====================================================

create function private.get_resource_audit_request_id()

returns uuid

language plpgsql

stable

set search_path = ''

as $$
declare

    v_request_id text;

begin

    v_request_id := nullif(

        current_setting(

            'npcms.audit_request_id',

            true

        ),

        ''

    );


    if v_request_id is null then

        return null;

    end if;


    begin

        return v_request_id::uuid;

    exception

        when invalid_text_representation then

            raise exception
                'Invalid audit request identifier'

                using errcode = '22023';

    end;

end;
$$;


-- =====================================================
-- 8. Participant activity audit trigger
-- =====================================================

create function private.track_participant_activity()

returns trigger

language plpgsql

security definer

set search_path = ''

as $$
declare

    v_action text;

    v_severity public.audit_severity;

    v_changed_fields text[] := '{}'::text[];

    v_request_id uuid;

begin

    -- -------------------------------------------------
    -- Participant registration
    -- -------------------------------------------------

    if tg_op = 'INSERT' then

        v_action := 'PARTICIPANT_CREATED';

        v_severity := 'INFO';


    -- -------------------------------------------------
    -- Participant update
    -- -------------------------------------------------

    elsif tg_op = 'UPDATE' then

        -- State reassignment is not an ordinary edit.
        -- Prevent silently moving a participant between
        -- state audit scopes.

        if old.state_id is distinct from new.state_id then

            raise exception
                'Participant state reassignment requires a dedicated workflow'

                using errcode = '42501';

        end if;


        -- Participant archival.

        if old.deleted_at is null

            and new.deleted_at is not null

        then

            v_action := 'PARTICIPANT_ARCHIVED';

            v_severity := 'WARNING';

            v_changed_fields := array[

                'deleted_at',

                'deleted_by'

            ]::text[];


        -- Participant restoration is not currently
        -- registered as an audit event.

        elsif old.deleted_at is not null

            and new.deleted_at is null

        then

            raise exception
                'Participant restoration requires a dedicated workflow'

                using errcode = '42501';


        else

            -- Only compare approved business fields.
            -- Verification, biometric and system fields
            -- are excluded.

            v_changed_fields :=

                private.get_auditable_changed_fields(

                    to_jsonb(old),

                    to_jsonb(new),

                    private.participant_auditable_fields()

                );


            -- Ignore updates without business changes.

            if cardinality(v_changed_fields) = 0 then

                return new;

            end if;


            v_action := 'PARTICIPANT_UPDATED';

            v_severity := 'INFO';

        end if;


    else

        raise exception
            'Unsupported participant audit operation'

            using errcode = '22023';

    end if;


    -- -------------------------------------------------
    -- Require authenticated administrator context
    -- -------------------------------------------------

    if auth.uid() is null then

        raise exception
            'Participant audit requires an authenticated administrator'

            using errcode = '42501';

    end if;


    v_request_id :=

        private.get_resource_audit_request_id();


    -- -------------------------------------------------
    -- Record the event in the current transaction
    -- -------------------------------------------------

    perform private.record_current_admin_audit_event(

        gen_random_uuid(),

        v_request_id,

        'PARTICIPANTS',

        v_action,

        v_severity,

        new.state_id,

        'participant',

        new.id,

        v_changed_fields,

        '{}'::jsonb

    );


    return new;

end;
$$;


-- =====================================================
-- 9. School activity audit trigger
-- =====================================================

create function private.track_school_activity()

returns trigger

language plpgsql

security definer

set search_path = ''

as $$
declare

    v_action text;

    v_severity public.audit_severity;

    v_changed_fields text[] := '{}'::text[];

    v_request_id uuid;

begin

    -- -------------------------------------------------
    -- School registration
    -- -------------------------------------------------

    if tg_op = 'INSERT' then

        v_action := 'SCHOOL_CREATED';

        v_severity := 'INFO';


    -- -------------------------------------------------
    -- School update
    -- -------------------------------------------------

    elsif tg_op = 'UPDATE' then

        if old.state_id is distinct from new.state_id then

            raise exception
                'School state reassignment requires a dedicated workflow'

                using errcode = '42501';

        end if;


        -- School archival.

        if old.deleted_at is null

            and new.deleted_at is not null

        then

            v_action := 'SCHOOL_ARCHIVED';

            v_severity := 'WARNING';

            v_changed_fields := array[

                'deleted_at',

                'deleted_by'

            ]::text[];


        -- School restoration is not currently supported.

        elsif old.deleted_at is not null

            and new.deleted_at is null

        then

            raise exception
                'School restoration requires a dedicated workflow'

                using errcode = '42501';


        else

            v_changed_fields :=

                private.get_auditable_changed_fields(

                    to_jsonb(old),

                    to_jsonb(new),

                    private.school_auditable_fields()

                );


            if cardinality(v_changed_fields) = 0 then

                return new;

            end if;


            v_action := 'SCHOOL_UPDATED';

            v_severity := 'INFO';

        end if;


    else

        raise exception
            'Unsupported school audit operation'

            using errcode = '22023';

    end if;


    -- -------------------------------------------------
    -- Require authenticated administrator context
    -- -------------------------------------------------

    if auth.uid() is null then

        raise exception
            'School audit requires an authenticated administrator'

            using errcode = '42501';

    end if;


    v_request_id :=

        private.get_resource_audit_request_id();


    -- -------------------------------------------------
    -- Record the event in the current transaction
    -- -------------------------------------------------

    perform private.record_current_admin_audit_event(

        gen_random_uuid(),

        v_request_id,

        'SCHOOLS',

        v_action,

        v_severity,

        new.state_id,

        'school',

        new.id,

        v_changed_fields,

        '{}'::jsonb

    );


    return new;

end;
$$;


-- =====================================================
-- 10. Protect audit helper functions
-- =====================================================

revoke all on function

    private.participant_auditable_fields()

from public, anon, authenticated, service_role;


revoke all on function

    private.school_auditable_fields()

from public, anon, authenticated, service_role;


revoke all on function

    private.get_auditable_changed_fields(

        jsonb,

        jsonb,

        text[]

    )

from public, anon, authenticated, service_role;


revoke all on function

    private.get_resource_audit_request_id()

from public, anon, authenticated, service_role;


revoke all on function

    private.track_participant_activity()

from public, anon, authenticated, service_role;


revoke all on function

    private.track_school_activity()

from public, anon, authenticated, service_role;


-- =====================================================
-- 11. Install participant activity trigger
-- =====================================================

create trigger npcms_audit_participant_activity

after insert or update

on public.participants

for each row

execute function private.track_participant_activity();


-- =====================================================
-- 12. Install school activity trigger
-- =====================================================

create trigger npcms_audit_school_activity

after insert or update

on public.schools

for each row

execute function private.track_school_activity();


-- =====================================================
-- 13. Database documentation
-- =====================================================

comment on function

    private.participant_auditable_fields()

is

'Approved participant business fields for ordinary
participant update auditing. Values are never persisted
in audit metadata.';


comment on function

    private.school_auditable_fields()

is

'Approved school business fields for ordinary
school update auditing.';


comment on function

    private.get_auditable_changed_fields(

        jsonb,

        jsonb,

        text[]

    )

is

'Returns sorted unique names of changed allowlisted
fields without returning their previous or new values.';


comment on function

    private.track_participant_activity()

is

'Records participant registration, ordinary business
field updates and soft deletion in the same transaction
as the participant mutation.';


comment on function

    private.track_school_activity()

is

'Records school registration, ordinary business
field updates and soft deletion in the same transaction
as the school mutation.';


commit;