begin;

alter table public.photo_upload_job_items
  add column document_id uuid
    references public.participant_documents(id),

  add column expected_current_document_id uuid
    references public.participant_documents(id),

  add column replace_existing_photo boolean
    not null default false,

  add column client_photo_id uuid;

create unique index bulk_photo_item_document_unique
on public.photo_upload_job_items(document_id)
where document_id is not null;

create unique index bulk_photo_item_client_unique
on public.photo_upload_job_items(
  photo_upload_job_id,
  client_photo_id
)
where client_photo_id is not null;

alter table public.photo_upload_job_items
add constraint bulk_photo_replacement_consent
check (
  expected_current_document_id is null
  or replace_existing_photo = true
);

-- Protect access to bulk upload items.
create or replace function private.require_bulk_photo_item(
  p_item_id uuid
)
returns public.photo_upload_job_items
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.photo_upload_job_items;
begin
  select i.*
  into v_item
  from public.photo_upload_job_items i
  join public.photo_upload_jobs j
    on j.id = i.photo_upload_job_id
  where i.id = p_item_id
    and j.created_by = auth.uid()
    and j.status = 'PROCESSING'
    and private.can_manage_bulk_jobs(j.state_id)
  for update of i;

  if not found then
    raise exception 'Photo upload item unavailable'
      using errcode = '42501';
  end if;

  return v_item;
end;
$$;

revoke all on function
private.require_bulk_photo_item(uuid)
from public, anon, authenticated;


-- Create the job and all assignments atomically.
create or replace function public.prepare_bulk_photo_upload_job(
  p_edition_id uuid,
  p_state_id uuid,
  p_upload_method public.photo_upload_method,
  p_import_job_id uuid,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.photo_upload_jobs;
  v_item jsonb;
  v_participant_id uuid;
  v_expected_id uuid;
  v_current_id uuid;
  v_replace boolean;
  v_filename text;
  v_count integer;
  v_result jsonb;
begin
  if not coalesce(
    private.can_manage_bulk_jobs(p_state_id),
    false
  ) then
    raise exception 'Access denied'
      using errcode = '42501';
  end if;

  if p_items is null
    or jsonb_typeof(p_items) <> 'array'
  then
    raise exception 'Invalid photograph assignments';
  end if;

  v_count := jsonb_array_length(p_items);

  if v_count < 1 or v_count > 500
    or pg_column_size(p_items) > 524288
  then
    raise exception 'Invalid photograph batch size';
  end if;

  select *
  into v_job
  from public.create_photo_upload_job(
    p_edition_id,
    p_state_id,
    p_upload_method,
    p_import_job_id
  );

  update public.photo_upload_jobs
  set status = 'VALIDATING',
      total_files = v_count
  where id = v_job.id;

  for v_item in
    select value
    from jsonb_array_elements(p_items)
  loop
    v_participant_id :=
      (v_item ->> 'participantId')::uuid;

    v_expected_id :=
      (v_item ->> 'expectedCurrentDocumentId')::uuid;

    v_replace := coalesce(
      (v_item ->> 'replaceExistingPhoto')::boolean,
      false
    );

    v_filename :=
      btrim(v_item ->> 'originalFilename');

    if v_filename is null
      or char_length(v_filename) not between 1 and 255
      or v_filename ~ '[[:cntrl:]]'
      or position('/' in v_filename) > 0
      or position(chr(92) in v_filename) > 0
    then
      raise exception 'Invalid photograph filename';
    end if;

    if not exists (
      select 1
      from public.participants p
      where p.id = v_participant_id
        and p.state_id = p_state_id
        and p.edition_id = p_edition_id
        and p.deleted_at is null
    ) then
      raise exception 'Participant unavailable'
        using errcode = '42501';
    end if;

    select d.id
    into v_current_id
    from public.participant_documents d
    where d.participant_id = v_participant_id
      and d.document_type = 'PASSPORT_PHOTO'
      and d.upload_status = 'READY'
      and d.is_current = true;

    if v_current_id is distinct from v_expected_id
    then
      raise exception 'Passport photograph has changed'
        using errcode = '40001';
    end if;

    if v_current_id is not null
      and not v_replace
    then
      raise exception 'Replacement consent required';
    end if;

    insert into public.photo_upload_job_items (
      photo_upload_job_id,
      state_id,
      edition_id,
      participant_id,
      original_filename,
      client_photo_id,
      match_method,
      expected_current_document_id,
      replace_existing_photo,
      status
    )
    values (
      v_job.id,
      p_state_id,
      p_edition_id,
      v_participant_id,
      v_filename,
      (v_item ->> 'photoId')::uuid,
      (v_item ->> 'matchMethod')::public.photo_match_method,
      v_expected_id,
      v_replace,
      'MATCHED'
    );
  end loop;

  update public.photo_upload_jobs
  set status = 'READY'
  where id = v_job.id;

  update public.photo_upload_jobs
  set status = 'PROCESSING'
  where id = v_job.id;

  select jsonb_build_object(
    'jobId', v_job.id,
    'items', jsonb_agg(
      jsonb_build_object(
        'itemId', i.id,
        'photoId', i.client_photo_id,
        'participantId', i.participant_id
      )
    )
  )
  into v_result
  from public.photo_upload_job_items i
  where i.photo_upload_job_id = v_job.id;

  return v_result;
end;
$$;


-- Reserve a document for one photograph job item.
create or replace function public.reserve_bulk_photo_upload_item(
  p_item_id uuid,
  p_file_size bigint,
  p_file_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.photo_upload_job_items;
  v_reservation record;
  v_document public.participant_documents;
begin
  v_item :=
    private.require_bulk_photo_item(p_item_id);

  if p_file_size is null
    or p_file_size not between 1 and 1048576
    or p_file_hash is null
    or p_file_hash !~ '^[a-f0-9]{64}$'
  then
    raise exception 'Invalid photograph metadata';
  end if;

  -- Idempotent reservation recovery.
  if v_item.status = 'UPLOADING'
    and v_item.document_id is not null
  then
    if v_item.file_hash is distinct from p_file_hash
      or v_item.file_size is distinct from p_file_size
    then
      raise exception 'Photograph reservation mismatch';
    end if;

    select *
    into v_document
    from public.participant_documents
    where id = v_item.document_id;

    return jsonb_build_object(
      'documentId', v_document.id,
      'bucketId', v_document.bucket_id,
      'objectPath', v_document.object_path
    );
  end if;

  if v_item.status <> 'MATCHED' then
    raise exception 'Photo item cannot be reserved';
  end if;

  select *
  into v_reservation
  from public.reserve_participant_document_upload(
    v_item.participant_id,
    'PASSPORT_PHOTO',
    'passport.jpg',
    'image/jpeg',
    p_file_size
  );

  update public.photo_upload_job_items
  set document_id = v_reservation.document_id,
      storage_path = v_reservation.object_path,
      content_type = 'image/jpeg',
      file_size = p_file_size,
      file_hash = p_file_hash,
      status = 'UPLOADING'
  where id = v_item.id;

  return jsonb_build_object(
    'documentId', v_reservation.document_id,
    'bucketId', v_reservation.bucket_id,
    'objectPath', v_reservation.object_path
  );
end;
$$;


-- Protect bulk documents from the existing public
-- finalization endpoint while retaining individual uploads.

alter function public.finalize_participant_document_upload(
  uuid, uuid
)
rename to finalize_participant_document_upload_internal;

revoke all on function
public.finalize_participant_document_upload_internal(uuid, uuid)
from public, anon, authenticated, service_role;

create function public.finalize_participant_document_upload(
  p_document_id uuid,
  p_expected_current_document_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.photo_upload_job_items
    where document_id = p_document_id
  ) then
    raise exception 'Bulk photograph verification required'
      using errcode = '42501';
  end if;

  perform public.finalize_participant_document_upload_internal(
    p_document_id,
    p_expected_current_document_id
  );
end;
$$;


-- Only the trusted backend can confirm that the
-- actual Storage image has passed verification.
create or replace function public.finalize_bulk_photo_upload_item(
  p_actor_id uuid,
  p_item_id uuid,
  p_verified_hash text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.photo_upload_job_items;
begin
  if auth.role() is distinct from 'service_role'
    or p_actor_id is null
  then
    raise exception 'Trusted backend required'
      using errcode = '42501';
  end if;

  -- Reuse the existing administrator authorization
  -- and document lifecycle checks.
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

  perform set_config(
    'request.jwt.claim.role',
    'authenticated',
    true
  );

  v_item :=
    private.require_bulk_photo_item(p_item_id);

  if v_item.file_hash is distinct from p_verified_hash
  then
    raise exception 'Photograph hash mismatch';
  end if;

  if v_item.status = 'UPLOADED' then
    return v_item.document_id;
  end if;

  if v_item.status <> 'UPLOADING'
    or v_item.document_id is null
  then
    raise exception 'Photograph is not ready for finalization';
  end if;

  perform public.finalize_participant_document_upload_internal(
    v_item.document_id,
    v_item.expected_current_document_id
  );

  update public.photo_upload_job_items
  set status = 'UPLOADED',
      uploaded_at = now(),
      error_message = null
  where id = v_item.id;

  return v_item.document_id;
end;
$$;


-- Mark photographs that never reached reservation
-- as skipped. Reserved photographs remain recoverable.
create or replace function public.skip_bulk_photo_upload_item(
  p_item_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.photo_upload_job_items;
begin
  v_item :=
    private.require_bulk_photo_item(p_item_id);

  if v_item.status <> 'MATCHED'
    or v_item.document_id is not null
  then
    raise exception 'Reserved photographs cannot be skipped';
  end if;

  update public.photo_upload_job_items
  set status = 'SKIPPED',
      error_message = 'Photograph was not processed'
  where id = v_item.id;
end;
$$;


-- Calculate the authoritative job status.
create or replace function public.complete_bulk_photo_upload_job(
  p_job_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.photo_upload_jobs;
  v_total integer;
  v_uploaded integer;
  v_unresolved integer;
begin
  select *
  into v_job
  from public.photo_upload_jobs
  where id = p_job_id
    and created_by = auth.uid()
    and private.can_manage_bulk_jobs(state_id)
  for update;

  if not found then
    raise exception 'Photo upload job unavailable'
      using errcode = '42501';
  end if;

  if v_job.status in (
    'COMPLETED',
    'PARTIALLY_COMPLETED',
    'FAILED'
  ) then
    return public.get_photo_upload_job_progress(
      p_job_id
    );
  end if;

  if v_job.status <> 'PROCESSING' then
    raise exception 'Photo upload job is not processing';
  end if;

  select
    count(*),
    count(*) filter (
      where status = 'UPLOADED'
    ),
    count(*) filter (
      where status not in (
        'UPLOADED', 'FAILED', 'SKIPPED'
      )
    )
  into
    v_total,
    v_uploaded,
    v_unresolved
  from public.photo_upload_job_items
  where photo_upload_job_id = p_job_id;

  if v_total <> v_job.total_files then
    raise exception 'Photo job item count mismatch';
  end if;

  -- Never finalize a job containing uncertain uploads.
  if v_unresolved > 0 then
    return public.get_photo_upload_job_progress(
      p_job_id
    );
  end if;

  update public.photo_upload_jobs
  set status = case
    when v_uploaded = v_total
      then 'COMPLETED'::public.bulk_job_status
    when v_uploaded > 0
      then 'PARTIALLY_COMPLETED'::public.bulk_job_status
    else 'FAILED'::public.bulk_job_status
  end
  where id = p_job_id;

  return public.get_photo_upload_job_progress(
    p_job_id
  );
end;
$$;


-- Explicit execution privileges.

revoke all on function
public.prepare_bulk_photo_upload_job(
  uuid, uuid, public.photo_upload_method, uuid, jsonb
)
from public, anon, authenticated;

grant execute on function
public.prepare_bulk_photo_upload_job(
  uuid, uuid, public.photo_upload_method, uuid, jsonb
)
to authenticated;

revoke all on function
public.reserve_bulk_photo_upload_item(uuid, bigint, text)
from public, anon, authenticated;

grant execute on function
public.reserve_bulk_photo_upload_item(uuid, bigint, text)
to authenticated;

revoke all on function
public.finalize_participant_document_upload(uuid, uuid)
from public, anon, authenticated;

grant execute on function
public.finalize_participant_document_upload(uuid, uuid)
to authenticated;

revoke all on function
public.finalize_bulk_photo_upload_item(uuid, uuid, text)
from public, anon, authenticated;

grant execute on function
public.finalize_bulk_photo_upload_item(uuid, uuid, text)
to service_role;

revoke all on function
public.skip_bulk_photo_upload_item(uuid)
from public, anon, authenticated;

grant execute on function
public.skip_bulk_photo_upload_item(uuid)
to authenticated;

revoke all on function
public.complete_bulk_photo_upload_job(uuid)
from public, anon, authenticated;

grant execute on function
public.complete_bulk_photo_upload_job(uuid)
to authenticated;

create or replace function private.is_pending_bulk_photo_object(
  p_bucket_id text,
  p_object_path text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.photo_upload_job_items i
    join public.participant_documents d
      on d.id = i.document_id
    where d.bucket_id = p_bucket_id
      and d.object_path = p_object_path
      and i.status = 'UPLOADING'
  );
$$;

revoke all on function
private.is_pending_bulk_photo_object(text, text)
from public, anon, authenticated;

grant execute on function
private.is_pending_bulk_photo_object(text, text)
to authenticated;


create policy "Protect pending bulk photograph objects"
on storage.objects
as restrictive
for delete
to authenticated
using (
  not private.is_pending_bulk_photo_object(
    bucket_id,
    name
  )
);

alter function public.fail_participant_document_upload(uuid)
rename to fail_participant_document_upload_internal;

revoke all on function
public.fail_participant_document_upload_internal(uuid)
from public, anon, authenticated, service_role;


create function public.fail_participant_document_upload(
  p_document_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.photo_upload_job_items
    where document_id = p_document_id
  ) then
    raise exception 'Bulk photograph lifecycle required'
      using errcode = '42501';
  end if;

  perform public.fail_participant_document_upload_internal(
    p_document_id
  );
end;
$$;

revoke all on function
public.fail_participant_document_upload(uuid)
from public, anon, authenticated;

grant execute on function
public.fail_participant_document_upload(uuid)
to authenticated;

alter function public.mark_participant_document_storage_deleted(uuid)
rename to mark_participant_document_storage_deleted_internal;

revoke all on function
public.mark_participant_document_storage_deleted_internal(uuid)
from public, anon, authenticated, service_role;


create function public.mark_participant_document_storage_deleted(
  p_document_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.photo_upload_job_items
    where document_id = p_document_id
      and status = 'UPLOADING'
  ) then
    raise exception 'Pending bulk photograph is protected'
      using errcode = '42501';
  end if;

  perform public.mark_participant_document_storage_deleted_internal(
    p_document_id
  );
end;
$$;

revoke all on function
public.mark_participant_document_storage_deleted(uuid)
from public, anon, authenticated;

grant execute on function
public.mark_participant_document_storage_deleted(uuid)
to authenticated;

alter table public.photo_upload_jobs
add column client_request_id uuid;

alter table public.photo_upload_jobs
add column request_payload jsonb;

create unique index photo_upload_job_request_unique
on public.photo_upload_jobs (
  created_by,
  client_request_id
)
where client_request_id is not null;


create or replace function public.prepare_bulk_photo_upload_job_idempotent(
  p_request_id uuid,
  p_edition_id uuid,
  p_state_id uuid,
  p_upload_method public.photo_upload_method,
  p_import_job_id uuid,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.photo_upload_jobs;
  v_payload jsonb;
  v_result jsonb;
  v_job_id uuid;
begin
  if auth.uid() is null
    or p_request_id is null
    or not coalesce(
      private.can_manage_bulk_jobs(p_state_id),
      false
    )
  then
    raise exception 'Access denied'
      using errcode = '42501';
  end if;

  if p_items is null
    or jsonb_typeof(p_items) <> 'array'
    or pg_column_size(p_items) > 524288
  then
    raise exception 'Invalid request payload';
  end if;

  v_payload := jsonb_build_object(
    'editionId', p_edition_id,
    'stateId', p_state_id,
    'uploadMethod', p_upload_method,
    'importJobId', p_import_job_id,
    'items', p_items
  );

  perform pg_advisory_xact_lock(
    hashtextextended(
      auth.uid()::text || ':' || p_request_id::text,
      0
    )
  );

  select *
  into v_job
  from public.photo_upload_jobs
  where created_by = auth.uid()
    and client_request_id = p_request_id;

  if found then
    if v_job.request_payload is distinct from v_payload
    then
      raise exception 'Request identifier already used';
    end if;

    return jsonb_build_object(
      'jobId', v_job.id,
      'items', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'itemId', i.id,
              'photoId', i.client_photo_id,
              'participantId', i.participant_id
            )
          ),
          '[]'::jsonb
        )
        from public.photo_upload_job_items i
        where i.photo_upload_job_id = v_job.id
      )
    );
  end if;

  v_result :=
    public.prepare_bulk_photo_upload_job(
      p_edition_id,
      p_state_id,
      p_upload_method,
      p_import_job_id,
      p_items
    );

  v_job_id :=
    (v_result ->> 'jobId')::uuid;

  update public.photo_upload_jobs
  set client_request_id = p_request_id,
      request_payload = v_payload
  where id = v_job_id;

  return v_result;
end;
$$;


revoke all on function
public.prepare_bulk_photo_upload_job_idempotent(
  uuid,
  uuid,
  uuid,
  public.photo_upload_method,
  uuid,
  jsonb
)
from public, anon, authenticated;

grant execute on function
public.prepare_bulk_photo_upload_job_idempotent(
  uuid,
  uuid,
  uuid,
  public.photo_upload_method,
  uuid,
  jsonb
)
to authenticated;


-- Prevent clients from bypassing the
-- idempotent preparation endpoint.

revoke all on function
public.prepare_bulk_photo_upload_job(
  uuid,
  uuid,
  public.photo_upload_method,
  uuid,
  jsonb
)
from public, anon, authenticated;

create unique index photo_upload_job_hash_unique
on public.photo_upload_job_items (
  photo_upload_job_id,
  file_hash
)
where file_hash is not null;

create or replace function public.fail_bulk_photo_upload_item(
  p_actor_id uuid,
  p_item_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.photo_upload_job_items;
begin
  if auth.role() is distinct from 'service_role'
    or p_actor_id is null
  then
    raise exception 'Trusted backend required'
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

  perform set_config(
    'request.jwt.claim.role',
    'authenticated',
    true
  );

  v_item :=
    private.require_bulk_photo_item(p_item_id);

  if v_item.status = 'FAILED' then
    return;
  end if;

  if v_item.status not in (
    'MATCHED',
    'UPLOADING'
  ) then
    raise exception 'Invalid failure transition';
  end if;

  if v_item.document_id is not null then
    perform public.fail_participant_document_upload_internal(
      v_item.document_id
    );
  end if;

  update public.photo_upload_job_items
  set status = 'FAILED',
      error_message = 'Photograph processing failed'
  where id = v_item.id;
end;
$$;


revoke all on function
public.fail_bulk_photo_upload_item(uuid, uuid)
from public, anon, authenticated;

grant execute on function
public.fail_bulk_photo_upload_item(uuid, uuid)
to service_role;

commit;