begin;

-- =====================================================
-- 1. RETRY LINEAGE
-- =====================================================

alter table public.photo_upload_jobs
add column retry_of_job_id uuid
references public.photo_upload_jobs(id);

alter table public.photo_upload_job_items
add column retry_of_item_id uuid
references public.photo_upload_job_items(id);

create index photo_upload_jobs_retry_of_idx
on public.photo_upload_jobs(retry_of_job_id)
where retry_of_job_id is not null;

create index photo_upload_items_retry_of_idx
on public.photo_upload_job_items(retry_of_item_id)
where retry_of_item_id is not null;

-- Prevent repeated retry jobs for the same source job.
-- Subsequent retries should originate from the latest job.

create unique index photo_upload_jobs_single_retry_idx
on public.photo_upload_jobs(retry_of_job_id)
where retry_of_job_id is not null;


-- =====================================================
-- 2. PERSISTENT RESERVATION RETRY COUNTERS
-- =====================================================

create or replace function private.track_photo_item_retry()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'UPLOADING'
    and new.status = 'UPLOADING'
    and old.document_id is not null
    and new.document_id = old.document_id
  then
    new.retry_count := old.retry_count + 1;
  end if;

  return new;
end;
$$;

create trigger track_photo_item_retry
before update on public.photo_upload_job_items
for each row
execute function private.track_photo_item_retry();


-- Explicitly record a recovery attempt.
-- This does not create a new document reservation.

create or replace function public.record_bulk_photo_retry(
  p_item_id uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.photo_upload_job_items;
  v_retry_count integer;
begin
  v_item :=
    private.require_bulk_photo_item(p_item_id);

  if v_item.status not in (
    'MATCHED',
    'UPLOADING'
  ) then
    raise exception 'Photo item cannot be retried'
      using errcode = '55000';
  end if;

  if v_item.retry_count >= 20 then
    raise exception 'Recovery attempt limit reached'
      using errcode = '55000';
  end if;

  update public.photo_upload_job_items
  set retry_count = retry_count + 1
  where id = v_item.id
  returning retry_count
  into v_retry_count;

  return v_retry_count;
end;
$$;

revoke all on function
public.record_bulk_photo_retry(uuid)
from public, anon, authenticated;

grant execute on function
public.record_bulk_photo_retry(uuid)
to authenticated;


-- =====================================================
-- 3. ABANDONED RESERVATION HANDLING
-- =====================================================

-- An abandoned reservation must first be marked FAILED.
-- The item lock prevents simultaneous successful
-- finalization through the existing bulk finalizer.

create or replace function public.abandon_bulk_photo_item(
  p_item_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.photo_upload_job_items;
  v_document public.participant_documents;
begin
  v_item :=
    private.require_bulk_photo_item(p_item_id);

  if v_item.status <> 'UPLOADING'
    or v_item.document_id is null
  then
    raise exception 'No pending reservation available'
      using errcode = '55000';
  end if;

  -- Avoid abandoning recently active uploads.
  if v_item.updated_at >
    clock_timestamp() - interval '30 minutes'
  then
    raise exception
      'Reservation must be inactive for 30 minutes'
      using errcode = '55000';
  end if;

  select *
  into v_document
  from public.participant_documents
  where id = v_item.document_id
    and participant_id = v_item.participant_id
    and state_id = v_item.state_id
    and uploaded_by = auth.uid()
  for update;

  if not found then
    raise exception 'Document reservation unavailable'
      using errcode = '42501';
  end if;

  if v_document.upload_status <> 'PENDING'
    or v_document.is_current = true
    or v_document.document_type <> 'PASSPORT_PHOTO'
    or v_document.bucket_id <> 'participant-photos'
  then
    raise exception 'Document cannot be abandoned'
      using errcode = '55000';
  end if;

  perform
    public.fail_participant_document_upload_internal(
      v_document.id
    );

  update public.photo_upload_job_items
  set status = 'FAILED',
      error_message =
        'Abandoned photograph reservation'
  where id = v_item.id;

  return jsonb_build_object(
    'itemId', v_item.id,
    'documentId', v_document.id,
    'status', 'FAILED'
  );
end;
$$;

revoke all on function
public.abandon_bulk_photo_item(uuid)
from public, anon, authenticated;

grant execute on function
public.abandon_bulk_photo_item(uuid)
to authenticated;


-- =====================================================
-- 4. CREATE RETRY JOB FROM TERMINAL JOB
-- =====================================================

create or replace function public.create_photo_retry_job(
  p_source_job_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source public.photo_upload_jobs;
  v_existing public.photo_upload_jobs;
  v_result jsonb;
  v_assignments jsonb;
  v_new_job_id uuid;
begin
  select *
  into v_source
  from public.photo_upload_jobs
  where id = p_source_job_id
    and created_by = auth.uid()
    and private.can_manage_bulk_jobs(state_id)
  for update;

  if not found then
    raise exception 'Source job unavailable'
      using errcode = '42501';
  end if;

  if v_source.status not in (
    'FAILED',
    'PARTIALLY_COMPLETED'
  ) then
    raise exception 'Source job is not retryable'
      using errcode = '55000';
  end if;

  -- Idempotent recovery of an existing retry job.

  select *
  into v_existing
  from public.photo_upload_jobs
  where retry_of_job_id = v_source.id;

  if found then
    return jsonb_build_object(
      'jobId', v_existing.id,
      'status', v_existing.status
    );
  end if;

  -- Refuse stale replacement consent.
  -- An administrator must return to matching
  -- if a participant's current photo has changed.

  if exists (
    select 1
    from public.photo_upload_job_items i
    where i.photo_upload_job_id = v_source.id
      and i.status in ('FAILED', 'SKIPPED')
      and i.expected_current_document_id
        is distinct from (
          select d.id
          from public.participant_documents d
          where d.participant_id = i.participant_id
            and d.document_type = 'PASSPORT_PHOTO'
            and d.upload_status = 'READY'
            and d.is_current = true
        )
  ) then
    raise exception
      'Current photograph changed. Review assignments again.'
      using errcode = '55000';
  end if;

  select jsonb_agg(
    jsonb_build_object(
      'photoId', gen_random_uuid(),
      'participantId', i.participant_id,
      'originalFilename', i.original_filename,
      'matchMethod', i.match_method,
      'expectedCurrentDocumentId',
        i.expected_current_document_id,
      'replaceExistingPhoto',
        i.replace_existing_photo
    )
    order by i.created_at, i.id
  )
  into v_assignments
  from public.photo_upload_job_items i
  where i.photo_upload_job_id = v_source.id
    and i.status in ('FAILED', 'SKIPPED')
    and i.participant_id is not null
    and i.match_method is not null;

  if v_assignments is null then
    raise exception 'No retryable photographs found'
      using errcode = '55000';
  end if;

  v_result :=
    public.prepare_bulk_photo_upload_job(
      v_source.edition_id,
      v_source.state_id,
      v_source.upload_method,
      v_source.import_job_id,
      v_assignments
    );

  v_new_job_id :=
    (v_result ->> 'jobId')::uuid;

  update public.photo_upload_jobs
  set retry_of_job_id = v_source.id
  where id = v_new_job_id;

  update public.photo_upload_job_items target
  set retry_of_item_id = source.id,
      retry_count = source.retry_count + 1
  from public.photo_upload_job_items source
  where target.photo_upload_job_id = v_new_job_id
    and source.photo_upload_job_id = v_source.id
    and source.participant_id = target.participant_id
    and source.status in ('FAILED', 'SKIPPED');

  return jsonb_build_object(
    'jobId', v_new_job_id,
    'status', 'PROCESSING'
  );
end;
$$;

revoke all on function
public.create_photo_retry_job(uuid)
from public, anon, authenticated;

grant execute on function
public.create_photo_retry_job(uuid)
to authenticated;


-- =====================================================
-- 5. REMOVE DOUBLE COUNTING OF RECOVERY ATTEMPTS
-- =====================================================

-- Recovery attempts are counted explicitly by the
-- record_bulk_photo_retry RPC. A general update trigger
-- would incorrectly count unrelated metadata changes.

drop trigger track_photo_item_retry
on public.photo_upload_job_items;

drop function private.track_photo_item_retry();

commit;