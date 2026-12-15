
-- ============================================================
-- NPCMS
-- Phase 3.7.2 Part 1
-- Bulk Management Authorization and Secure Job Creation
-- ============================================================


-- ============================================================
-- 1. BULK MANAGEMENT AUTHORIZATION HELPERS
-- ============================================================

create or replace function private.can_manage_bulk_jobs(
  p_state_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    auth.uid() is not null
    and private.is_active_admin()
    and private.can_access_state(p_state_id),
    false
  );
$$;

revoke all on function
  private.can_manage_bulk_jobs(uuid)
from public, anon, authenticated;

grant execute on function
  private.can_manage_bulk_jobs(uuid)
to authenticated;


-- ============================================================
-- 2. IMPORT JOBS RLS
-- ============================================================

create policy import_jobs_select_policy
on public.import_jobs
for select
to authenticated
using (
  private.can_manage_bulk_jobs(state_id)
);


-- ============================================================
-- 3. IMPORT JOB ROWS RLS
-- ============================================================

create policy import_job_rows_select_policy
on public.import_job_rows
for select
to authenticated
using (
  private.can_manage_bulk_jobs(state_id)
);


-- ============================================================
-- 4. PHOTO UPLOAD JOBS RLS
-- ============================================================

create policy photo_upload_jobs_select_policy
on public.photo_upload_jobs
for select
to authenticated
using (
  private.can_manage_bulk_jobs(state_id)
);


-- ============================================================
-- 5. PHOTO UPLOAD JOB ITEMS RLS
-- ============================================================

create policy photo_upload_job_items_select_policy
on public.photo_upload_job_items
for select
to authenticated
using (
  private.can_manage_bulk_jobs(state_id)
);


-- ============================================================
-- 6. TABLE PERMISSIONS
-- Administrators may read authorized records.
-- All mutations must use controlled RPCs.
-- ============================================================

revoke all on table
  public.import_jobs,
  public.import_job_rows,
  public.photo_upload_jobs,
  public.photo_upload_job_items
from public, anon, authenticated;

grant select on table
  public.import_jobs,
  public.import_job_rows,
  public.photo_upload_jobs,
  public.photo_upload_job_items
to authenticated;


-- ============================================================
-- 7. SECURE IMPORT JOB CREATION
-- ============================================================

create or replace function public.create_import_job(
  p_edition_id uuid,
  p_state_id uuid,
  p_file_name text
)
returns public.import_jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.import_jobs;
  v_file_name text;
begin

  -- Confirm administrator authorization.

  if not private.can_manage_bulk_jobs(p_state_id) then
    raise exception 'Unauthorized import operation.'
      using errcode = '42501';
  end if;

  -- Validate the file name.

  v_file_name := pg_catalog.btrim(p_file_name);

  if v_file_name is null
    or pg_catalog.length(v_file_name) = 0
    or pg_catalog.length(v_file_name) > 255
  then
    raise exception 'Invalid import filename.'
      using errcode = '22023';
  end if;

  -- Reject paths and control characters.

  if pg_catalog.strpos(v_file_name, '/') > 0
    or pg_catalog.strpos(v_file_name, chr(92)) > 0
    or v_file_name ~ '[[:cntrl:]]'
  then
    raise exception 'Invalid import filename.'
      using errcode = '22023';
  end if;

  -- Only Excel and CSV are accepted.

  if pg_catalog.lower(v_file_name)
    !~ '\.(xlsx|csv)$'
  then
    raise exception 'Only XLSX and CSV files are supported.'
      using errcode = '22023';
  end if;

  -- Confirm registration is currently open.

  perform 1
  from public.championship_editions
  where id = p_edition_id
    and is_current = true
    and status = 'REGISTRATION_OPEN'
    and (
      registration_opens_at is null
      or registration_opens_at <= pg_catalog.now()
    )
    and (
      registration_closes_at is null
      or registration_closes_at > pg_catalog.now()
    )
  for share;

  if not found then
    raise exception 'Registration is currently closed.'
      using errcode = '55000';
  end if;

  -- Create a draft job.

  insert into public.import_jobs (
    edition_id,
    state_id,
    file_name,
    status,
    total_rows,
    created_by
  )
  values (
    p_edition_id,
    p_state_id,
    v_file_name,
    'DRAFT',
    0,
    auth.uid()
  )
  returning * into v_job;

  return v_job;

end;
$$;

revoke all on function
  public.create_import_job(uuid, uuid, text)
from public, anon, authenticated;

grant execute on function
  public.create_import_job(uuid, uuid, text)
to authenticated;


-- ============================================================
-- 8. SECURE PHOTO UPLOAD JOB CREATION
-- ============================================================

create or replace function public.create_photo_upload_job(
  p_edition_id uuid,
  p_state_id uuid,
  p_upload_method public.photo_upload_method,
  p_import_job_id uuid default null
)
returns public.photo_upload_jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.photo_upload_jobs;
begin

  if not private.can_manage_bulk_jobs(p_state_id) then
    raise exception 'Unauthorized photograph upload.'
      using errcode = '42501';
  end if;

  if p_upload_method is null then
    raise exception 'Upload method is required.'
      using errcode = '22023';
  end if;

  -- Confirm the championship edition is operational.
  -- Photo uploads may continue after registration closes.

  perform 1
  from public.championship_editions
  where id = p_edition_id
    and is_current = true
    and status in (
      'REGISTRATION_OPEN',
      'REGISTRATION_CLOSED'
    )
  for share;

  if not found then
    raise exception 'Championship edition is unavailable.'
      using errcode = '55000';
  end if;

  -- Validate the optional spreadsheet import relationship.

  if p_import_job_id is not null then

    perform 1
    from public.import_jobs
    where id = p_import_job_id
      and state_id = p_state_id
      and edition_id = p_edition_id
      and status in (
        'COMPLETED',
        'PARTIALLY_COMPLETED'
      )
    for share;

    if not found then
      raise exception 'Invalid or incomplete import job.'
        using errcode = '22023';
    end if;

  end if;

  insert into public.photo_upload_jobs (
    edition_id,
    state_id,
    import_job_id,
    upload_method,
    status,
    total_files,
    created_by
  )
  values (
    p_edition_id,
    p_state_id,
    p_import_job_id,
    p_upload_method,
    'DRAFT',
    0,
    auth.uid()
  )
  returning * into v_job;

  return v_job;

end;
$$;

revoke all on function
  public.create_photo_upload_job(
    uuid,
    uuid,
    public.photo_upload_method,
    uuid
  )
from public, anon, authenticated;

grant execute on function
  public.create_photo_upload_job(
    uuid,
    uuid,
    public.photo_upload_method,
    uuid
  )
to authenticated;


-- ============================================================
-- 9. IMPORT JOB STATUS TRANSITION GUARD
-- ============================================================

create or replace function private.guard_import_job_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin

  -- Job identity and jurisdiction are immutable.

  if new.id is distinct from old.id
    or new.state_id is distinct from old.state_id
    or new.edition_id is distinct from old.edition_id
    or new.created_by is distinct from old.created_by
    or new.created_at is distinct from old.created_at
    or new.file_name is distinct from old.file_name
  then
    raise exception 'Import job identity cannot be modified.'
      using errcode = '22023';
  end if;

  if old.status in (
    'COMPLETED',
    'PARTIALLY_COMPLETED',
    'FAILED',
    'CANCELLED'
  ) then
    raise exception 'Import job is already finalized.'
      using errcode = '55000';
  end if;

  if new.status is distinct from old.status then

    if not (
      (
        old.status = 'DRAFT'
        and new.status in (
          'VALIDATING',
          'FAILED',
          'CANCELLED'
        )
      )
      or
      (
        old.status = 'VALIDATING'
        and new.status in (
          'READY',
          'FAILED',
          'CANCELLED'
        )
      )
      or
      (
        old.status = 'READY'
        and new.status in (
          'VALIDATING',
          'PROCESSING',
          'FAILED',
          'CANCELLED'
        )
      )
      or
      (
        old.status = 'PROCESSING'
        and new.status in (
          'COMPLETED',
          'PARTIALLY_COMPLETED',
          'FAILED'
        )
      )
    ) then
      raise exception 'Invalid import job status transition.'
        using errcode = '55000';
    end if;

    if new.status = 'PROCESSING'
      and new.started_at is null
    then
      new.started_at := pg_catalog.now();
    end if;

    if new.status in (
      'COMPLETED',
      'PARTIALLY_COMPLETED',
      'FAILED',
      'CANCELLED'
    ) then
      new.completed_at := pg_catalog.now();
    end if;

  end if;

  return new;

end;
$$;

revoke all on function
  private.guard_import_job_update()
from public, anon, authenticated;

create trigger guard_import_job_update
before update on public.import_jobs
for each row
execute function private.guard_import_job_update();


-- ============================================================
-- 10. PHOTO JOB STATUS TRANSITION GUARD
-- ============================================================

create or replace function private.guard_photo_job_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin

  if new.id is distinct from old.id
    or new.state_id is distinct from old.state_id
    or new.edition_id is distinct from old.edition_id
    or new.created_by is distinct from old.created_by
    or new.created_at is distinct from old.created_at
    or new.import_job_id is distinct from old.import_job_id
    or new.upload_method is distinct from old.upload_method
  then
    raise exception 'Photo upload job identity cannot be modified.'
      using errcode = '22023';
  end if;

  if old.status in (
    'COMPLETED',
    'PARTIALLY_COMPLETED',
    'FAILED',
    'CANCELLED'
  ) then
    raise exception 'Photo upload job is already finalized.'
      using errcode = '55000';
  end if;

  if new.status is distinct from old.status then

    if not (
      (
        old.status = 'DRAFT'
        and new.status in (
          'VALIDATING',
          'FAILED',
          'CANCELLED'
        )
      )
      or
      (
        old.status = 'VALIDATING'
        and new.status in (
          'READY',
          'FAILED',
          'CANCELLED'
        )
      )
      or
      (
        old.status = 'READY'
        and new.status in (
          'VALIDATING',
          'PROCESSING',
          'FAILED',
          'CANCELLED'
        )
      )
      or
      (
        old.status = 'PROCESSING'
        and new.status in (
          'COMPLETED',
          'PARTIALLY_COMPLETED',
          'FAILED'
        )
      )
    ) then
      raise exception 'Invalid photo job status transition.'
        using errcode = '55000';
    end if;

    if new.status = 'PROCESSING'
      and new.started_at is null
    then
      new.started_at := pg_catalog.now();
    end if;

    if new.status in (
      'COMPLETED',
      'PARTIALLY_COMPLETED',
      'FAILED',
      'CANCELLED'
    ) then
      new.completed_at := pg_catalog.now();
    end if;

  end if;

  return new;

end;
$$;

revoke all on function
  private.guard_photo_job_update()
from public, anon, authenticated;

create trigger guard_photo_job_update
before update on public.photo_upload_jobs
for each row
execute function private.guard_photo_job_update();


-- ============================================================
-- 11. SECURE IMPORT JOB CANCELLATION
-- ============================================================

create or replace function public.cancel_import_job(
  p_job_id uuid
)
returns public.import_jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.import_jobs;
begin

  select *
  into v_job
  from public.import_jobs
  where id = p_job_id
    and private.can_manage_bulk_jobs(state_id)
  for update;

  if not found then
    raise exception 'Import job unavailable.'
      using errcode = '42501';
  end if;

  if v_job.status not in (
    'DRAFT',
    'VALIDATING',
    'READY'
  ) then
    raise exception 'Import job cannot be cancelled.'
      using errcode = '55000';
  end if;

  update public.import_jobs
  set status = 'CANCELLED'
  where id = p_job_id
  returning * into v_job;

  return v_job;

end;
$$;

revoke all on function
  public.cancel_import_job(uuid)
from public, anon, authenticated;

grant execute on function
  public.cancel_import_job(uuid)
to authenticated;


-- ============================================================
-- 12. SECURE PHOTO JOB CANCELLATION
-- ============================================================

create or replace function public.cancel_photo_upload_job(
  p_job_id uuid
)
returns public.photo_upload_jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.photo_upload_jobs;
begin

  select *
  into v_job
  from public.photo_upload_jobs
  where id = p_job_id
    and private.can_manage_bulk_jobs(state_id)
  for update;

  if not found then
    raise exception 'Photo upload job unavailable.'
      using errcode = '42501';
  end if;

  if v_job.status not in (
    'DRAFT',
    'VALIDATING',
    'READY'
  ) then
    raise exception 'Photo upload job cannot be cancelled.'
      using errcode = '55000';
  end if;

  update public.photo_upload_jobs
  set status = 'CANCELLED'
  where id = p_job_id
  returning * into v_job;

  return v_job;

end;
$$;

revoke all on function
  public.cancel_photo_upload_job(uuid)
from public, anon, authenticated;

grant execute on function
  public.cancel_photo_upload_job(uuid)
to authenticated;


-- ============================================================
-- 13. IMPORT JOB PROGRESS
-- Security invoker preserves caller RLS.
-- ============================================================

create or replace function public.get_import_job_progress(
  p_job_id uuid
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_job public.import_jobs;
  v_counts jsonb;
begin

  select *
  into v_job
  from public.import_jobs
  where id = p_job_id;

  if not found then
    raise exception 'Import job unavailable.'
      using errcode = '42501';
  end if;

  select pg_catalog.jsonb_build_object(
    'recordedRows', count(*),
    'pendingRows', count(*) filter (
      where status = 'PENDING'
    ),
    'validRows', count(*) filter (
      where status = 'VALID'
    ),
    'invalidRows', count(*) filter (
      where status = 'INVALID'
    ),
    'duplicateRows', count(*) filter (
      where status = 'DUPLICATE'
    ),
    'importedRows', count(*) filter (
      where status = 'IMPORTED'
    ),
    'failedRows', count(*) filter (
      where status = 'FAILED'
    ),
    'skippedRows', count(*) filter (
      where status = 'SKIPPED'
    )
  )
  into v_counts
  from public.import_job_rows
  where import_job_id = p_job_id;

  return pg_catalog.jsonb_build_object(
    'jobId', v_job.id,
    'status', v_job.status,
    'totalRows', v_job.total_rows,
    'counts', v_counts,
    'createdAt', v_job.created_at,
    'startedAt', v_job.started_at,
    'completedAt', v_job.completed_at
  );

end;
$$;

revoke all on function
  public.get_import_job_progress(uuid)
from public, anon, authenticated;

grant execute on function
  public.get_import_job_progress(uuid)
to authenticated;


-- ============================================================
-- 14. PHOTO UPLOAD JOB PROGRESS
-- ============================================================

create or replace function public.get_photo_upload_job_progress(
  p_job_id uuid
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_job public.photo_upload_jobs;
  v_counts jsonb;
begin

  select *
  into v_job
  from public.photo_upload_jobs
  where id = p_job_id;

  if not found then
    raise exception 'Photo upload job unavailable.'
      using errcode = '42501';
  end if;

  select pg_catalog.jsonb_build_object(
    'recordedFiles', count(*),
    'pendingFiles', count(*) filter (
      where status = 'PENDING'
    ),
    'matchedFiles', count(*) filter (
      where status = 'MATCHED'
    ),
    'unmatchedFiles', count(*) filter (
      where status = 'UNMATCHED'
    ),
    'invalidFiles', count(*) filter (
      where status = 'INVALID'
    ),
    'uploadingFiles', count(*) filter (
      where status = 'UPLOADING'
    ),
    'uploadedFiles', count(*) filter (
      where status = 'UPLOADED'
    ),
    'failedFiles', count(*) filter (
      where status = 'FAILED'
    ),
    'skippedFiles', count(*) filter (
      where status = 'SKIPPED'
    )
  )
  into v_counts
  from public.photo_upload_job_items
  where photo_upload_job_id = p_job_id;

  return pg_catalog.jsonb_build_object(
    'jobId', v_job.id,
    'status', v_job.status,
    'totalFiles', v_job.total_files,
    'counts', v_counts,
    'createdAt', v_job.created_at,
    'startedAt', v_job.started_at,
    'completedAt', v_job.completed_at
  );

end;
$$;

revoke all on function
  public.get_photo_upload_job_progress(uuid)
from public, anon, authenticated;

grant execute on function
  public.get_photo_upload_job_progress(uuid)
to authenticated;


-- ============================================================
-- END OF PHASE 3.7.2 PART 1
-- ============================================================
