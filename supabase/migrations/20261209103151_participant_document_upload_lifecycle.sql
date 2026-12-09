begin;

-- Existing metadata records are treated as READY.
alter table public.participant_documents
  add column upload_status text not null default 'READY';

alter table public.participant_documents
  drop constraint if exists participant_documents_replacement_valid;

alter table public.participant_documents
  add constraint participant_documents_upload_status_valid
  check (upload_status in ('PENDING', 'READY', 'FAILED'));

alter table public.participant_documents
  add constraint participant_documents_upload_lifecycle_valid
  check (
    (
      upload_status in ('PENDING', 'FAILED')
      and is_current = false
      and replaced_at is null
    )
    or
    (
      upload_status = 'READY'
      and (
        (is_current = true and replaced_at is null)
        or
        (is_current = false and replaced_at is not null)
      )
    )
  );

create index if not exists participant_documents_upload_cleanup_idx
  on public.participant_documents (upload_status, uploaded_at)
  where upload_status in ('PENDING', 'FAILED');


-- Reserve a private Storage path before uploading.
-- The database determines the participant's state and bucket.
create or replace function public.reserve_participant_document_upload(
  p_participant_id uuid,
  p_document_type text,
  p_file_name text,
  p_content_type text,
  p_size_bytes bigint
)
returns table (
  document_id uuid,
  bucket_id text,
  object_path text
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_state_id uuid;
  v_document_type text;
  v_file_name text;
  v_content_type text;
  v_extension text;
  v_bucket_id text;
  v_max_bytes bigint;
  v_object_path text;
  v_document_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required'
      using errcode = '28000';
  end if;

  if coalesce(private.is_active_admin(), false) is not true then
    raise exception 'An active administrator account is required'
      using errcode = '42501';
  end if;

  v_document_type := upper(btrim(coalesce(p_document_type, '')));
  v_file_name := btrim(coalesce(p_file_name, ''));
  v_content_type := lower(btrim(coalesce(p_content_type, '')));
  v_extension := lower(substring(v_file_name from '\.([^.]+)$'));

  if p_participant_id is null then
    raise exception 'Participant ID is required';
  end if;

  if v_file_name = ''
    or char_length(v_file_name) > 255
    or v_file_name ~ '[[:cntrl:]]'
    or position('/' in v_file_name) > 0
    or position(chr(92) in v_file_name) > 0
  then
    raise exception 'Invalid file name';
  end if;

  if p_size_bytes is null or p_size_bytes < 1 then
    raise exception 'File size must be greater than zero';
  end if;

  case v_document_type
    when 'PASSPORT_PHOTO' then
      v_bucket_id := 'participant-photos';
      v_max_bytes := 5 * 1024 * 1024;

      if v_content_type not in (
        'image/jpeg',
        'image/png',
        'image/webp'
      ) then
        raise exception 'Unsupported passport photo content type';
      end if;

    when 'SIGNED_REGISTRATION_FORM' then
      v_bucket_id := 'participant-documents';
      v_max_bytes := 10 * 1024 * 1024;

      if v_content_type not in (
        'application/pdf',
        'image/jpeg',
        'image/png'
      ) then
        raise exception 'Unsupported registration document content type';
      end if;

    when 'BIOMETRIC_EXEMPTION_EVIDENCE' then
      v_bucket_id := 'participant-exemption-evidence';
      v_max_bytes := 10 * 1024 * 1024;

      if v_content_type not in (
        'application/pdf',
        'image/jpeg',
        'image/png'
      ) then
        raise exception 'Unsupported exemption evidence content type';
      end if;

    else
      raise exception 'Unsupported participant document type';
  end case;

  if p_size_bytes > v_max_bytes then
    raise exception 'File exceeds the permitted size for this document type';
  end if;

  if v_extension is null
    or not (
      (v_extension in ('jpg', 'jpeg') and v_content_type = 'image/jpeg')
      or (v_extension = 'png' and v_content_type = 'image/png')
      or (v_extension = 'webp' and v_content_type = 'image/webp')
      or (v_extension = 'pdf' and v_content_type = 'application/pdf')
    )
  then
    raise exception 'File extension does not match its content type';
  end if;

  -- Lock the participant while reserving an upload.
  select p.state_id
    into v_state_id
  from public.participants as p
  where p.id = p_participant_id
    and p.deleted_at is null
  for update;

  if not found then
    raise exception 'Participant was not found or is archived';
  end if;

  if coalesce(private.can_access_state(v_state_id), false) is not true then
    raise exception 'You are not authorized to upload documents for this participant'
      using errcode = '42501';
  end if;

  v_object_path :=
    v_state_id::text || '/' ||
    p_participant_id::text || '/' ||
    v_document_type || '/' ||
    gen_random_uuid()::text || '.' ||
    v_extension;

  insert into public.participant_documents (
    participant_id,
    state_id,
    document_type,
    bucket_id,
    object_path,
    file_name,
    content_type,
    size_bytes,
    is_current,
    uploaded_by,
    upload_status
  )
  values (
    p_participant_id,
    v_state_id,
    v_document_type,
    v_bucket_id,
    v_object_path,
    v_file_name,
    v_content_type,
    p_size_bytes,
    false,
    v_user_id,
    'PENDING'
  )
  returning id into v_document_id;

  return query
    select v_document_id, v_bucket_id, v_object_path;
end;
$function$;


-- Finalize only after the Storage object exists.
-- Replacement of the previous current document happens atomically here.
create or replace function public.finalize_participant_document_upload(
  p_document_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_document public.participant_documents%rowtype;
  v_state_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required'
      using errcode = '28000';
  end if;

  if coalesce(private.is_active_admin(), false) is not true then
    raise exception 'An active administrator account is required'
      using errcode = '42501';
  end if;

  select d.*
    into v_document
  from public.participant_documents as d
  where d.id = p_document_id
    and d.uploaded_by = v_user_id
    and d.upload_status = 'PENDING'
  for update;

  if not found then
    raise exception 'Pending upload was not found or is not owned by this administrator';
  end if;

  -- Recheck participant status and authorization at finalization time.
  select p.state_id
    into v_state_id
  from public.participants as p
  where p.id = v_document.participant_id
    and p.state_id = v_document.state_id
    and p.deleted_at is null
  for update;

  if not found then
    raise exception 'Participant was not found or is archived';
  end if;

  if coalesce(private.can_access_state(v_state_id), false) is not true then
    raise exception 'You are no longer authorized to finalize this upload'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from storage.objects as o
    where o.bucket_id = v_document.bucket_id
      and o.name = v_document.object_path
      and case
        when coalesce(o.metadata ->> 'size', '') ~ '^[0-9]{1,12}$'
          then (o.metadata ->> 'size')::bigint
        else null
      end = v_document.size_bytes
  ) then
    raise exception 'Uploaded Storage object is missing or its actual size does not match the reservation';
  end if;

  -- Only photos and signed forms have one current document per participant.
  if v_document.document_type in (
    'PASSPORT_PHOTO',
    'SIGNED_REGISTRATION_FORM'
  ) then
    update public.participant_documents as d
    set
      is_current = false,
      replaced_at = clock_timestamp()
    where d.participant_id = v_document.participant_id
      and d.document_type = v_document.document_type
      and d.upload_status = 'READY'
      and d.is_current = true;
  end if;

  update public.participant_documents
  set
    upload_status = 'READY',
    is_current = true,
    replaced_at = null
  where id = v_document.id
    and upload_status = 'PENDING';
end;
$function$;


-- Mark an unsuccessful pending upload as FAILED.
create or replace function public.fail_participant_document_upload(
  p_document_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_document public.participant_documents%rowtype;
  v_state_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required'
      using errcode = '28000';
  end if;

  if coalesce(private.is_active_admin(), false) is not true then
    raise exception 'An active administrator account is required'
      using errcode = '42501';
  end if;

  select d.*
    into v_document
  from public.participant_documents as d
  where d.id = p_document_id
    and d.uploaded_by = v_user_id
    and d.upload_status = 'PENDING'
  for update;

  if not found then
    raise exception 'Pending upload was not found or is not owned by this administrator';
  end if;

  select p.state_id
    into v_state_id
  from public.participants as p
  where p.id = v_document.participant_id
    and p.state_id = v_document.state_id
  for update;

  if not found
    or coalesce(private.can_access_state(v_state_id), false) is not true
  then
    raise exception 'You are not authorized to update this upload'
      using errcode = '42501';
  end if;

  update public.participant_documents
  set upload_status = 'FAILED'
  where id = v_document.id
    and upload_status = 'PENDING';
end;
$function$;


-- Record that an object was successfully removed from Storage.
-- Used for failed uploads and replaced historical documents.
create or replace function public.mark_participant_document_storage_deleted(
  p_document_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_document public.participant_documents%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required'
      using errcode = '28000';
  end if;

  if coalesce(private.is_active_admin(), false) is not true then
    raise exception 'An active administrator account is required'
      using errcode = '42501';
  end if;

  select d.*
    into v_document
  from public.participant_documents as d
  where d.id = p_document_id
  for update;

  if not found then
    raise exception 'Participant document was not found';
  end if;

  if coalesce(private.can_access_state(v_document.state_id), false) is not true then
    raise exception 'You are not authorized to manage this document'
      using errcode = '42501';
  end if;

  if v_document.storage_deleted_at is not null then
    return;
  end if;

  if v_document.upload_status = 'FAILED' then
    if v_document.uploaded_by <> v_user_id then
      raise exception 'Only the uploading administrator may clean up this failed upload'
        using errcode = '42501';
    end if;
  elsif not (
    v_document.upload_status = 'READY'
    and v_document.is_current = false
    and v_document.replaced_at is not null
  ) then
    raise exception 'Only failed uploads or replaced documents can be marked as deleted';
  end if;

  if exists (
    select 1
    from storage.objects as o
    where o.bucket_id = v_document.bucket_id
      and o.name = v_document.object_path
  ) then
    raise exception 'Storage object still exists; remove it before marking it deleted';
  end if;

  update public.participant_documents
  set storage_deleted_at = clock_timestamp()
  where id = v_document.id;
end;
$function$;


-- Storage upload is allowed only for a matching pending reservation.
drop policy if exists "Authorized admins upload participant documents"
  on storage.objects;

create policy "Authorized admins upload participant documents"
on storage.objects
for insert
to authenticated
with check (
  bucket_id in (
    'participant-photos',
    'participant-documents',
    'participant-exemption-evidence'
  )
  and exists (
    select 1
    from public.participant_documents as d
    join public.participants as p
      on p.id = d.participant_id
     and p.state_id = d.state_id
    where d.bucket_id = storage.objects.bucket_id
      and d.object_path = storage.objects.name
      and d.uploaded_by = auth.uid()
      and d.upload_status = 'PENDING'
      and d.is_current = false
      and d.storage_deleted_at is null
      and p.deleted_at is null
      and private.can_access_state(d.state_id)
  )
);


-- Reads are restricted to current, finalized documents.
drop policy if exists "Admins read current authorized participant files"
  on storage.objects;

create policy "Admins read current authorized participant files"
on storage.objects
for select
to authenticated
using (
  bucket_id in (
    'participant-photos',
    'participant-documents',
    'participant-exemption-evidence'
  )
  and exists (
    select 1
    from public.participant_documents as d
    join public.participants as p
      on p.id = d.participant_id
     and p.state_id = d.state_id
    where d.bucket_id = storage.objects.bucket_id
      and d.object_path = storage.objects.name
      and d.upload_status = 'READY'
      and d.is_current = true
      and d.storage_deleted_at is null
      and p.deleted_at is null
      and private.can_access_state(d.state_id)
  )
);


-- Deletion is allowed for the uploader's pending/failed upload,
-- or for a replaced historical document within the administrator's state.
drop policy if exists "Admins delete replaced participant files"
  on storage.objects;

create policy "Admins delete replaced participant files"
on storage.objects
for delete
to authenticated
using (
  bucket_id in (
    'participant-photos',
    'participant-documents',
    'participant-exemption-evidence'
  )
  and exists (
    select 1
    from public.participant_documents as d
    where d.bucket_id = storage.objects.bucket_id
      and d.object_path = storage.objects.name
      and d.storage_deleted_at is null
      and private.can_access_state(d.state_id)
      and (
        (
          d.uploaded_by = auth.uid()
          and d.upload_status in ('PENDING', 'FAILED')
        )
        or
        (
          d.upload_status = 'READY'
          and d.is_current = false
          and d.replaced_at is not null
        )
      )
  )
);


-- RPCs are available only to authenticated users.
revoke all on function public.reserve_participant_document_upload(
  uuid, text, text, text, bigint
) from public, anon;

revoke all on function public.finalize_participant_document_upload(uuid)
  from public, anon;

revoke all on function public.fail_participant_document_upload(uuid)
  from public, anon;

revoke all on function public.mark_participant_document_storage_deleted(uuid)
  from public, anon;

grant execute on function public.reserve_participant_document_upload(
  uuid, text, text, text, bigint
) to authenticated;

grant execute on function public.finalize_participant_document_upload(uuid)
  to authenticated;

grant execute on function public.fail_participant_document_upload(uuid)
  to authenticated;

grant execute on function public.mark_participant_document_storage_deleted(uuid)
  to authenticated;

commit;