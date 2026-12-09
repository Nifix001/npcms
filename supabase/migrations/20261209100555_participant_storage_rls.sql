begin;

-- =====================================================
-- NPCMS PHASE 3.5.3
-- PARTICIPANT STORAGE ROW LEVEL SECURITY
-- =====================================================

-- =====================================================
-- 1. ALLOW AUTHORIZED ADMINISTRATORS TO READ METADATA
-- =====================================================

-- Direct writes remain blocked.
-- Metadata creation and modification will use protected
-- server-side database operations in Phase 3.5.4.

revoke insert, update, delete
on public.participant_documents
from anon, authenticated;

grant select
on public.participant_documents
to authenticated;

drop policy if exists
  "Admins read authorized participant document metadata"
on public.participant_documents;

create policy
  "Admins read authorized participant document metadata"
on public.participant_documents
for select
to authenticated
using (
  private.can_access_state(state_id)
);


-- =====================================================
-- 2. STORAGE INSERT: UPLOAD AUTHORIZATION
-- =====================================================

-- An administrator must first have a matching metadata
-- record. The metadata must identify the uploader,
-- bucket, object path and authorized participant state.

drop policy if exists
  "Authorized admins upload participant documents"
on storage.objects;

create policy
  "Authorized admins upload participant documents"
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
    from public.participant_documents d
    join public.participants p
      on p.id = d.participant_id
     and p.state_id = d.state_id
    where d.bucket_id = storage.objects.bucket_id
      and d.object_path = storage.objects.name
      and d.uploaded_by = (select auth.uid())
      and d.is_current = true
      and d.storage_deleted_at is null
      and p.deleted_at is null
      and private.can_access_state(d.state_id)
  )
);


-- =====================================================
-- 3. STORAGE SELECT: DOWNLOAD AND SIGNED URL ACCESS
-- =====================================================

-- Only current documents with registered metadata
-- and existing storage-deletion eligibility can be read.

drop policy if exists
  "Admins read current authorized participant files"
on storage.objects;

create policy
  "Admins read current authorized participant files"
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
    from public.participant_documents d
    where d.bucket_id = storage.objects.bucket_id
      and d.object_path = storage.objects.name
      and d.is_current = true
      and d.storage_deleted_at is null
      and private.can_access_state(d.state_id)
  )
);


-- =====================================================
-- 4. STORAGE DELETE: REPLACED FILE CLEANUP
-- =====================================================

-- Current evidence cannot be directly deleted.
-- A file must first be marked as replaced in the
-- metadata table by an authorized server-side operation.

drop policy if exists
  "Admins delete replaced participant files"
on storage.objects;

create policy
  "Admins delete replaced participant files"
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
    from public.participant_documents d
    where d.bucket_id = storage.objects.bucket_id
      and d.object_path = storage.objects.name
      and d.is_current = false
      and d.storage_deleted_at is null
      and private.can_access_state(d.state_id)
  )
);


-- =====================================================
-- 5. NO STORAGE UPDATE POLICY
-- =====================================================

-- There is deliberately no UPDATE policy.
-- File replacement must use a new random object path.
-- Storage uploads must use upsert: false.

comment on table public.participant_documents is
'Participant document metadata. Reads are restricted by state jurisdiction. Writes are reserved for protected server-side operations.';

commit;
