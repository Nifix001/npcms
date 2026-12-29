begin;

-- =====================================================
-- NPCMS PHASE 3.11.5
-- DATA MANAGEMENT AND ID CARD ACTIVITY AUDITING
-- =====================================================


-- =====================================================
-- 1. Register additional audit event definitions
-- =====================================================

insert into private.audit_event_definitions (
    action,
    module,
    resource_type,
    requires_state,
    requires_resource,
    allow_system_actor,
    allowed_outcomes,
    minimum_severity,
    is_active
)
values
(
    'IMPORT_JOB_PARTIALLY_COMPLETED',
    'IMPORTS',
    'import_job',
    true,
    true,
    false,
    '{SUCCESS}',
    'WARNING',
    true
),
(
    'PHOTO_UPLOAD_JOB_CREATED',
    'PHOTOS',
    'photo_upload_job',
    true,
    true,
    false,
    '{SUCCESS}',
    'INFO',
    true
),
(
    'PHOTO_UPLOAD_JOB_COMPLETED',
    'PHOTOS',
    'photo_upload_job',
    true,
    true,
    false,
    '{SUCCESS}',
    'INFO',
    true
),
(
    'PHOTO_UPLOAD_JOB_PARTIALLY_COMPLETED',
    'PHOTOS',
    'photo_upload_job',
    true,
    true,
    false,
    '{SUCCESS}',
    'WARNING',
    true
),
(
    'PHOTO_UPLOAD_JOB_FAILED',
    'PHOTOS',
    'photo_upload_job',
    true,
    true,
    false,
    '{FAILURE}',
    'WARNING',
    true
),
(
    'PHOTO_UPLOAD_JOB_CANCELLED',
    'PHOTOS',
    'photo_upload_job',
    true,
    true,
    false,
    '{SUCCESS}',
    'WARNING',
    true
),
(
    'EXPORT_JOB_CANCELLED',
    'EXPORTS',
    'export_job',
    false,
    true,
    false,
    '{SUCCESS}',
    'WARNING',
    true
),
(
    'ID_CARD_SUPERSEDED',
    'ID_CARDS',
    'participant',
    true,
    true,
    false,
    '{SUCCESS}',
    'INFO',
    true
),
(
    'ID_CARD_EXPIRED',
    'ID_CARDS',
    'participant',
    true,
    true,
    true,
    '{SUCCESS}',
    'INFO',
    true
),
(
    'ID_CARD_PRINT_REQUESTED',
    'ID_CARDS',
    'participant',
    true,
    true,
    false,
    '{SUCCESS}',
    'INFO',
    true
)
on conflict (action) do nothing;


-- =====================================================
-- 2. Validate required database columns
-- =====================================================

do $$
declare
    v_required record;
begin
    for v_required in
        select *
        from (
            values
                ('import_jobs', 'id'),
                ('import_jobs', 'state_id'),
                ('import_jobs', 'created_by'),
                ('import_jobs', 'status'),
                ('import_jobs', 'total_rows'),

                ('photo_upload_jobs', 'id'),
                ('photo_upload_jobs', 'state_id'),
                ('photo_upload_jobs', 'created_by'),
                ('photo_upload_jobs', 'status'),
                ('photo_upload_jobs', 'total_files'),

                ('export_jobs', 'id'),
                ('export_jobs', 'state_id'),
                ('export_jobs', 'created_by'),
                ('export_jobs', 'status'),
                ('export_jobs', 'total_records'),

                ('participant_documents', 'id'),
                ('participant_documents', 'participant_id'),
                ('participant_documents', 'state_id'),
                ('participant_documents', 'uploaded_by'),
                ('participant_documents', 'document_type'),
                ('participant_documents', 'upload_status'),
                ('participant_documents', 'is_current'),

                ('export_download_events', 'id'),
                ('export_download_events', 'export_job_id'),
                ('export_download_events', 'downloaded_by'),

                ('participant_id_card_events', 'id'),
                ('participant_id_card_events', 'card_id'),
                ('participant_id_card_events', 'participant_id'),
                ('participant_id_card_events', 'state_id'),
                ('participant_id_card_events', 'event_type'),
                ('participant_id_card_events', 'performed_by')
        ) as required(table_name, column_name)
    loop
        if not exists (
            select 1
            from information_schema.columns c
            where c.table_schema = 'public'
            and c.table_name = v_required.table_name
            and c.column_name = v_required.column_name
        ) then
            raise exception
                'Missing required column: %.%',
                v_required.table_name,
                v_required.column_name;
        end if;
    end loop;
end;
$$;


-- =====================================================
-- 3. Validate all required audit event definitions
-- =====================================================

do $$
declare
    v_action text;
begin
    foreach v_action in array array[
        'IMPORT_JOB_CREATED',
        'IMPORT_JOB_COMPLETED',
        'IMPORT_JOB_PARTIALLY_COMPLETED',
        'IMPORT_JOB_FAILED',
        'IMPORT_JOB_CANCELLED',

        'PHOTO_UPLOAD_JOB_CREATED',
        'PHOTO_UPLOAD_JOB_COMPLETED',
        'PHOTO_UPLOAD_JOB_PARTIALLY_COMPLETED',
        'PHOTO_UPLOAD_JOB_FAILED',
        'PHOTO_UPLOAD_JOB_CANCELLED',

        'PASSPORT_PHOTO_UPLOADED',
        'PASSPORT_PHOTO_REPLACED',

        'EXPORT_JOB_CREATED',
        'EXPORT_JOB_COMPLETED',
        'EXPORT_JOB_FAILED',
        'EXPORT_JOB_CANCELLED',
        'EXPORT_DOWNLOAD_AUTHORIZED',

        'DOCUMENT_UPLOADED',
        'DOCUMENT_REPLACED',

        'ID_CARD_GENERATED',
        'ID_CARD_REVOKED',
        'ID_CARD_SUPERSEDED',
        'ID_CARD_EXPIRED',
        'ID_CARD_PRINT_REQUESTED'
    ]::text[]
    loop
        if not exists (
            select 1
            from private.audit_event_definitions
            where action = v_action
            and is_active = true
        ) then
            raise exception
                'Required audit event is missing: %',
                v_action;
        end if;
    end loop;
end;
$$;


-- =====================================================
-- 4. Internal data management audit recorder
-- =====================================================

create function private.record_data_management_audit(
    p_action text,
    p_actor_id uuid,
    p_state_id uuid,
    p_resource_id uuid,
    p_outcome public.audit_outcome,
    p_metadata jsonb,
    p_event_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_definition private.audit_event_definitions%rowtype;
begin

    if p_action is null or p_action not in (
        'IMPORT_JOB_CREATED',
        'IMPORT_JOB_COMPLETED',
        'IMPORT_JOB_PARTIALLY_COMPLETED',
        'IMPORT_JOB_FAILED',
        'IMPORT_JOB_CANCELLED',

        'PHOTO_UPLOAD_JOB_CREATED',
        'PHOTO_UPLOAD_JOB_COMPLETED',
        'PHOTO_UPLOAD_JOB_PARTIALLY_COMPLETED',
        'PHOTO_UPLOAD_JOB_FAILED',
        'PHOTO_UPLOAD_JOB_CANCELLED',

        'PASSPORT_PHOTO_UPLOADED',
        'PASSPORT_PHOTO_REPLACED',

        'EXPORT_JOB_CREATED',
        'EXPORT_JOB_COMPLETED',
        'EXPORT_JOB_FAILED',
        'EXPORT_JOB_CANCELLED',
        'EXPORT_DOWNLOAD_AUTHORIZED',

        'DOCUMENT_UPLOADED',
        'DOCUMENT_REPLACED',

        'ID_CARD_GENERATED',
        'ID_CARD_REVOKED',
        'ID_CARD_SUPERSEDED',
        'ID_CARD_EXPIRED',
        'ID_CARD_PRINT_REQUESTED'
    ) then
        raise exception 'Unsupported data management audit event'
            using errcode = '22023';
    end if;

    select *
    into strict v_definition
    from private.audit_event_definitions
    where action = p_action
    and is_active = true;

    -- The actor must come from the authenticated
    -- context or a trusted business record.

    if p_actor_id is null
        and not v_definition.allow_system_actor
    then
        raise exception 'Data management audit actor required'
            using errcode = '42501';
    end if;

    perform private.record_audit_event(
        p_actor_id,
        coalesce(p_event_id, gen_random_uuid()),
        private.get_resource_audit_request_id(),
        v_definition.module,
        p_action,
        p_outcome,
        v_definition.minimum_severity,
        p_state_id,
        v_definition.resource_type,
        p_resource_id,
        '{}'::text[],
        coalesce(p_metadata, '{}'::jsonb)
    );

end;
$$;


-- =====================================================
-- 5. Import job activity auditing
-- =====================================================

create function private.track_import_job_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_action text;
    v_actor_id uuid;
    v_outcome public.audit_outcome := 'SUCCESS';
    v_metadata jsonb;
begin

    v_actor_id := coalesce(auth.uid(), new.created_by);

    if tg_op = 'INSERT' then

        v_action := 'IMPORT_JOB_CREATED';

        v_metadata := jsonb_build_object(
            'newStatus', new.status::text,
            'recordCount', new.total_rows
        );

    elsif tg_op = 'UPDATE' then

        if old.created_by is distinct from new.created_by
            or old.state_id is distinct from new.state_id
        then
            raise exception 'Import job ownership cannot change'
                using errcode = '42501';
        end if;

        if old.status is not distinct from new.status then
            return new;
        end if;

        case new.status::text
            when 'COMPLETED' then
                v_action := 'IMPORT_JOB_COMPLETED';

            when 'PARTIALLY_COMPLETED' then
                v_action := 'IMPORT_JOB_PARTIALLY_COMPLETED';

            when 'FAILED' then
                v_action := 'IMPORT_JOB_FAILED';
                v_outcome := 'FAILURE';

            when 'CANCELLED' then
                v_action := 'IMPORT_JOB_CANCELLED';

            else
                return new;
        end case;

        v_metadata := jsonb_build_object(
            'previousStatus', old.status::text,
            'newStatus', new.status::text,
            'recordCount', new.total_rows
        );

    end if;

    perform private.record_data_management_audit(
        v_action,
        v_actor_id,
        new.state_id,
        new.id,
        v_outcome,
        v_metadata,
        gen_random_uuid()
    );

    return new;

end;
$$;


-- =====================================================
-- 6. Bulk passport upload job activity auditing
-- =====================================================

create function private.track_photo_upload_job_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_action text;
    v_actor_id uuid;
    v_outcome public.audit_outcome := 'SUCCESS';
    v_metadata jsonb;
begin

    v_actor_id := coalesce(auth.uid(), new.created_by);

    if tg_op = 'INSERT' then

        v_action := 'PHOTO_UPLOAD_JOB_CREATED';

        v_metadata := jsonb_build_object(
            'newStatus', new.status::text,
            'recordCount', new.total_files,
            'bulk', true
        );

    elsif tg_op = 'UPDATE' then

        if old.created_by is distinct from new.created_by
            or old.state_id is distinct from new.state_id
        then
            raise exception 'Photo upload job ownership cannot change'
                using errcode = '42501';
        end if;

        if old.status is not distinct from new.status then
            return new;
        end if;

        case new.status::text
            when 'COMPLETED' then
                v_action := 'PHOTO_UPLOAD_JOB_COMPLETED';

            when 'PARTIALLY_COMPLETED' then
                v_action :=
                    'PHOTO_UPLOAD_JOB_PARTIALLY_COMPLETED';

            when 'FAILED' then
                v_action := 'PHOTO_UPLOAD_JOB_FAILED';
                v_outcome := 'FAILURE';

            when 'CANCELLED' then
                v_action := 'PHOTO_UPLOAD_JOB_CANCELLED';

            else
                return new;
        end case;

        v_metadata := jsonb_build_object(
            'previousStatus', old.status::text,
            'newStatus', new.status::text,
            'recordCount', new.total_files,
            'bulk', true
        );

    end if;

    perform private.record_data_management_audit(
        v_action,
        v_actor_id,
        new.state_id,
        new.id,
        v_outcome,
        v_metadata,
        gen_random_uuid()
    );

    return new;

end;
$$;


-- =====================================================
-- 7. Export job activity auditing
-- =====================================================

create function private.track_export_job_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_action text;
    v_actor_id uuid;
    v_outcome public.audit_outcome := 'SUCCESS';
    v_metadata jsonb;
begin

    -- Some export lifecycle RPCs run with
    -- a privileged client and no authenticated UID.
    -- The job owner is the fallback attribution.

    v_actor_id := coalesce(auth.uid(), new.created_by);

    if tg_op = 'INSERT' then

        v_action := 'EXPORT_JOB_CREATED';

        v_metadata := jsonb_build_object(
            'newStatus', new.status::text
        );

    elsif tg_op = 'UPDATE' then

        if old.created_by is distinct from new.created_by
            or old.state_id is distinct from new.state_id
        then
            raise exception 'Export job ownership cannot change'
                using errcode = '42501';
        end if;

        if old.status is not distinct from new.status then
            return new;
        end if;

        case new.status::text
            when 'COMPLETED' then
                v_action := 'EXPORT_JOB_COMPLETED';

            when 'FAILED' then
                v_action := 'EXPORT_JOB_FAILED';
                v_outcome := 'FAILURE';

            when 'CANCELLED' then
                v_action := 'EXPORT_JOB_CANCELLED';

            else
                return new;
        end case;

        v_metadata := jsonb_build_object(
            'previousStatus', old.status::text,
            'newStatus', new.status::text,
            'recordCount', new.total_records
        );

    end if;

    perform private.record_data_management_audit(
        v_action,
        v_actor_id,
        new.state_id,
        new.id,
        v_outcome,
        v_metadata,
        gen_random_uuid()
    );

    return new;

end;
$$;


-- =====================================================
-- 8. Export download authorization auditing
-- =====================================================

create function private.track_export_download_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_job public.export_jobs%rowtype;
begin

    if auth.uid() is distinct from new.downloaded_by then
        raise exception 'Invalid export download actor'
            using errcode = '42501';
    end if;

    select *
    into strict v_job
    from public.export_jobs
    where id = new.export_job_id;

    if v_job.created_by is distinct from new.downloaded_by then
        raise exception 'Invalid export download ownership'
            using errcode = '42501';
    end if;

    perform private.record_data_management_audit(
        'EXPORT_DOWNLOAD_AUTHORIZED',
        new.downloaded_by,
        v_job.state_id,
        v_job.id,
        'SUCCESS',
        '{}'::jsonb,
        new.id
    );

    return new;

end;
$$;


-- =====================================================
-- 9. Document and passport photograph auditing
-- =====================================================

create function private.track_document_upload_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_action text;
    v_actor_id uuid;
    v_resource_id uuid;
    v_is_replacement boolean;
    v_is_passport boolean;
begin

    -- Only completed and current documents
    -- generate successful upload events.

    if new.upload_status <> 'READY'
        or new.is_current is distinct from true
    then
        return new;
    end if;

    if tg_op = 'UPDATE' then

        if old.upload_status = 'READY'
            and old.is_current = true
        then
            return new;
        end if;

    end if;

    if not exists (
        select 1
        from public.participants p
        where p.id = new.participant_id
        and p.state_id = new.state_id
    ) then
        raise exception 'Invalid document audit scope'
            using errcode = '42501';
    end if;

    v_actor_id := coalesce(auth.uid(), new.uploaded_by);

    -- The existing document lifecycle marks the
    -- previous document as non-current before
    -- finalizing the replacement.

    select exists (
        select 1
        from public.participant_documents d
        where d.participant_id = new.participant_id
        and d.state_id = new.state_id
        and d.document_type = new.document_type
        and d.id <> new.id
        and d.upload_status = 'READY'
        and d.is_current = false
        and d.replaced_at is not null
    )
    into v_is_replacement;

    v_is_passport :=
        upper(new.document_type) in (
            'PASSPORT_PHOTO',
            'PASSPORT_PHOTOGRAPH'
        );

    if v_is_passport then

        v_resource_id := new.participant_id;

        if v_is_replacement then
            v_action := 'PASSPORT_PHOTO_REPLACED';
        else
            v_action := 'PASSPORT_PHOTO_UPLOADED';
        end if;

    else

        v_resource_id := new.id;

        if v_is_replacement then
            v_action := 'DOCUMENT_REPLACED';
        else
            v_action := 'DOCUMENT_UPLOADED';
        end if;

    end if;

    perform private.record_data_management_audit(
        v_action,
        v_actor_id,
        new.state_id,
        v_resource_id,
        'SUCCESS',
        '{}'::jsonb,
        gen_random_uuid()
    );

    return new;

end;
$$;


-- =====================================================
-- 10. ID card lifecycle auditing
-- =====================================================

create function private.track_id_card_event_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_action text;
    v_actor_id uuid;
begin

    case new.event_type::text

        when 'ISSUED' then
            v_action := 'ID_CARD_GENERATED';

        when 'REVOKED' then
            v_action := 'ID_CARD_REVOKED';

        when 'SUPERSEDED' then
            v_action := 'ID_CARD_SUPERSEDED';

        when 'EXPIRED' then
            v_action := 'ID_CARD_EXPIRED';

        when 'PRINT_REQUESTED' then
            v_action := 'ID_CARD_PRINT_REQUESTED';

        else
            raise exception 'Unsupported ID card audit event'
                using errcode = '22023';

    end case;

    if not exists (
        select 1
        from public.participant_id_cards c
        where c.id = new.card_id
        and c.participant_id = new.participant_id
        and c.state_id = new.state_id
    ) then
        raise exception 'Invalid ID card audit scope'
            using errcode = '42501';
    end if;

    if auth.uid() is not null
        and new.performed_by is not null
        and auth.uid() is distinct from new.performed_by
    then
        raise exception 'Invalid ID card audit actor'
            using errcode = '42501';
    end if;

    v_actor_id := coalesce(
        auth.uid(),
        new.performed_by
    );

    perform private.record_data_management_audit(
        v_action,
        v_actor_id,
        new.state_id,
        new.participant_id,
        'SUCCESS',
        '{}'::jsonb,
        new.id
    );

    return new;

end;
$$;


-- =====================================================
-- 11. Restrict internal function access
-- =====================================================

revoke all on function
    private.record_data_management_audit(
        text,
        uuid,
        uuid,
        uuid,
        public.audit_outcome,
        jsonb,
        uuid
    )
from public, anon, authenticated, service_role;

revoke all on function
    private.track_import_job_activity()
from public, anon, authenticated, service_role;

revoke all on function
    private.track_photo_upload_job_activity()
from public, anon, authenticated, service_role;

revoke all on function
    private.track_export_job_activity()
from public, anon, authenticated, service_role;

revoke all on function
    private.track_export_download_activity()
from public, anon, authenticated, service_role;

revoke all on function
    private.track_document_upload_activity()
from public, anon, authenticated, service_role;

revoke all on function
    private.track_id_card_event_activity()
from public, anon, authenticated, service_role;


-- =====================================================
-- 12. Install transactional audit triggers
-- =====================================================

create trigger npcms_audit_import_job_activity
after insert or update
on public.import_jobs
for each row
execute function private.track_import_job_activity();


create trigger npcms_audit_photo_upload_job_activity
after insert or update
on public.photo_upload_jobs
for each row
execute function private.track_photo_upload_job_activity();


create trigger npcms_audit_export_job_activity
after insert or update
on public.export_jobs
for each row
execute function private.track_export_job_activity();


create trigger npcms_audit_export_download_activity
after insert
on public.export_download_events
for each row
execute function private.track_export_download_activity();


create trigger npcms_audit_document_upload_activity
after insert or update
on public.participant_documents
for each row
execute function private.track_document_upload_activity();


create trigger npcms_audit_id_card_event_activity
after insert
on public.participant_id_card_events
for each row
execute function private.track_id_card_event_activity();


commit;