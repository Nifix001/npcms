begin;

-- Replace the original finalization function with a version
-- that supports optimistic concurrency for passport photos.
drop function public.finalize_participant_document_upload(uuid);

create function public.finalize_participant_document_upload(
  p_document_id uuid,
  p_expected_current_document_id uuid default null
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
  v_current_document_id uuid;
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

  -- Lock the participant to serialize document finalization.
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

  -- Confirm that the uploaded object exists and its actual size
  -- matches the size reserved in the metadata table.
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

  -- Prevent stale passport-photo replacements.
  -- NULL means the administrator expected no existing photo.
  if v_document.document_type = 'PASSPORT_PHOTO' then
    select d.id
      into v_current_document_id
    from public.participant_documents as d
    where d.participant_id = v_document.participant_id
      and d.document_type = 'PASSPORT_PHOTO'
      and d.upload_status = 'READY'
      and d.is_current = true
    for update;

    if v_current_document_id is distinct from
       p_expected_current_document_id then
      raise exception 'The current passport photograph has changed. Refresh the participant and try again.'
        using errcode = '40001';
    end if;
  end if;

  -- Photos and signed registration forms have one current
  -- document per participant. Exemption evidence can be multiple.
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

  -- A new passport photograph requires participant review.
  -- Existing biometric status and enrollment remain untouched.
  if v_document.document_type = 'PASSPORT_PHOTO' then
    update public.participants
    set
      verification_status = 'PENDING',
      verification_remarks =
        'Passport photograph updated. Review required.',
      verified_at = null,
      verified_by = null,
      updated_by = v_user_id,
      updated_at = clock_timestamp()
    where id = v_document.participant_id
      and deleted_at is null;
  end if;
end;
$function$;

revoke all on function public.finalize_participant_document_upload(
  uuid, uuid
) from public, anon;

grant execute on function public.finalize_participant_document_upload(
  uuid, uuid
) to authenticated;

commit;
