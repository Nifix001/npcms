begin;

-- =====================================================
-- NPCMS PHASE 3.5.2
-- PARTICIPANT DOCUMENTS DATABASE SCHEMA
-- =====================================================

create table public.participant_documents (
  id uuid primary key default gen_random_uuid(),

  participant_id uuid not null,
  state_id uuid not null,

  document_type text not null,

  bucket_id text not null,

  object_path text not null unique,

  file_name text not null,

  content_type text not null,

  size_bytes bigint not null,

  is_current boolean not null default true,

  uploaded_by uuid not null
    references public.profiles(id)
    on delete restrict,

  uploaded_at timestamptz
    not null default now(),

  replaced_at timestamptz,

  storage_deleted_at timestamptz,

  constraint participant_documents_participant_state_fk
    foreign key (participant_id, state_id)
    references public.participants(id, state_id)
    on delete restrict,

  constraint participant_documents_type_valid
    check (
      document_type in (
        'PASSPORT_PHOTO',
        'SIGNED_REGISTRATION_FORM',
        'BIOMETRIC_EXEMPTION_EVIDENCE'
      )
    ),

  constraint participant_documents_bucket_valid
    check (
      bucket_id in (
        'participant-photos',
        'participant-documents',
        'participant-exemption-evidence'
      )
    ),

  constraint participant_documents_size_valid
    check (size_bytes > 0),

  constraint participant_documents_filename_valid
    check (
      char_length(btrim(file_name)) between 1 and 255
      and position('/' in file_name) = 0
      and position(chr(92) in file_name) = 0
    ),

  constraint participant_documents_path_valid
    check (
      object_path =
        state_id::text || '/' ||
        participant_id::text || '/' ||
        document_type || '/' ||
        split_part(object_path, '/', 4)

      and object_path ~
        (
          '^' ||
          state_id::text || '/' ||
          participant_id::text || '/' ||
          document_type ||
          '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|jpeg|png|webp)$'
        )
    ),

  constraint participant_documents_type_metadata_valid
    check (
      (
        document_type = 'PASSPORT_PHOTO'
        and bucket_id = 'participant-photos'
        and content_type in (
          'image/jpeg',
          'image/png',
          'image/webp'
        )
        and size_bytes <= 5242880
      )
      or
      (
        document_type = 'SIGNED_REGISTRATION_FORM'
        and bucket_id = 'participant-documents'
        and content_type in (
          'application/pdf',
          'image/jpeg',
          'image/png'
        )
        and size_bytes <= 10485760
      )
      or
      (
        document_type = 'BIOMETRIC_EXEMPTION_EVIDENCE'
        and bucket_id = 'participant-exemption-evidence'
        and content_type in (
          'application/pdf',
          'image/jpeg',
          'image/png'
        )
        and size_bytes <= 10485760
      )
    ),

  constraint participant_documents_file_extension_valid
    check (
      (
        content_type = 'application/pdf'
        and lower(object_path) ~ '\.pdf$'
      )
      or
      (
        content_type = 'image/jpeg'
        and lower(object_path) ~ '\.(jpg|jpeg)$'
      )
      or
      (
        content_type = 'image/png'
        and lower(object_path) ~ '\.png$'
      )
      or
      (
        content_type = 'image/webp'
        and lower(object_path) ~ '\.webp$'
      )
    ),

  constraint participant_documents_replacement_valid
    check (
      (is_current and replaced_at is null)
      or
      (not is_current and replaced_at is not null)
    ),

  constraint participant_documents_storage_deletion_valid
    check (
      storage_deleted_at is null
      or not is_current
    )
);

-- One current passport photo and signed form per participant.
-- Exemption evidence may contain multiple supporting files.

create unique index
  participant_documents_current_unique_idx
on public.participant_documents (
  participant_id,
  document_type
)
where
  is_current = true
  and document_type in (
    'PASSPORT_PHOTO',
    'SIGNED_REGISTRATION_FORM'
  );

-- Efficient participant document lookup.

create index participant_documents_participant_idx
on public.participant_documents (
  participant_id,
  document_type,
  uploaded_at desc
);

-- Efficient state-scoped document lookup.

create index participant_documents_state_idx
on public.participant_documents (
  state_id,
  uploaded_at desc
);

-- Efficient uploader history lookup.

create index participant_documents_uploader_idx
on public.participant_documents (
  uploaded_by,
  uploaded_at desc
);

-- Enable row-level security.
-- Access policies and secure services are implemented
-- in subsequent Phase 3.5 steps.

alter table public.participant_documents
enable row level security;

-- No direct client access until the appropriate
-- policies and secure server-side access are ready.

revoke all on table public.participant_documents
from public, anon, authenticated;

comment on table public.participant_documents is
'Private metadata for participant photographs, signed registration forms and biometric exemption evidence. File contents are stored in private Supabase Storage buckets.';

comment on column public.participant_documents.object_path is
'Storage object path: state UUID / participant UUID / document type / random file UUID and extension.';

comment on column public.participant_documents.storage_deleted_at is
'Timestamp when the corresponding Storage object was physically removed, while its minimal metadata was retained.';

commit;
