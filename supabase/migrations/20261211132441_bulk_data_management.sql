
-- ============================================================
-- NPCMS
-- Phase 3.7.1: Bulk Data Management Foundation
-- ============================================================


-- ============================================================
-- 1. DATABASE ENUMS
-- ============================================================

create type public.bulk_job_status as enum (
  'DRAFT',
  'VALIDATING',
  'READY',
  'PROCESSING',
  'COMPLETED',
  'PARTIALLY_COMPLETED',
  'FAILED',
  'CANCELLED'
);

create type public.import_row_status as enum (
  'PENDING',
  'VALID',
  'INVALID',
  'DUPLICATE',
  'IMPORTED',
  'FAILED',
  'SKIPPED'
);

create type public.photo_upload_method as enum (
  'MULTIPLE_FILES',
  'FOLDER',
  'ZIP'
);

create type public.photo_match_method as enum (
  'REGISTRATION_ID',
  'EXCEL_FILENAME',
  'MANUAL'
);

create type public.photo_upload_item_status as enum (
  'PENDING',
  'MATCHED',
  'UNMATCHED',
  'INVALID',
  'UPLOADING',
  'UPLOADED',
  'FAILED',
  'SKIPPED'
);


-- ============================================================
-- 2. IMPORT JOBS
-- ============================================================

create table public.import_jobs (
  id uuid primary key default gen_random_uuid(),

  edition_id uuid not null
    references public.championship_editions(id)
    on delete restrict,

  state_id uuid not null
    references public.states(id)
    on delete restrict,

  file_name text not null
    check (length(trim(file_name)) > 0),

  file_path text,

  status public.bulk_job_status
    not null default 'DRAFT',

  total_rows integer not null default 0
    check (total_rows >= 0),

  created_by uuid not null
    references public.profiles(id)
    on delete restrict,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  started_at timestamptz,

  completed_at timestamptz,

  error_message text,

  constraint import_jobs_state_edition_unique
    unique (id, state_id, edition_id),

  constraint import_jobs_completion_time_check
    check (
      completed_at is null
      or started_at is null
      or completed_at >= started_at
    )
);


-- ============================================================
-- 3. IMPORT JOB ROWS
-- ============================================================

create table public.import_job_rows (
  id uuid primary key default gen_random_uuid(),

  import_job_id uuid not null,

  state_id uuid not null,

  edition_id uuid not null,

  row_number integer not null
    check (row_number > 0),

  participant_id uuid,

  passport_filename text,

  status public.import_row_status
    not null default 'PENDING',

  validation_errors jsonb
    not null default '[]'::jsonb,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  constraint import_rows_job_scope_fk
    foreign key (
      import_job_id,
      state_id,
      edition_id
    )
    references public.import_jobs(
      id,
      state_id,
      edition_id
    )
    on delete restrict,

  constraint import_rows_participant_scope_fk
    foreign key (
      participant_id,
      state_id,
      edition_id
    )
    references public.participants(
      id,
      state_id,
      edition_id
    )
    on delete restrict,

  constraint import_rows_number_unique
    unique (import_job_id, row_number),

  constraint import_rows_validation_errors_check
    check (
      jsonb_typeof(validation_errors) = 'array'
    ),

  constraint import_rows_imported_participant_check
    check (
      status <> 'IMPORTED'
      or participant_id is not null
    )
);


-- ============================================================
-- 4. PHOTO UPLOAD JOBS
-- ============================================================

create table public.photo_upload_jobs (
  id uuid primary key default gen_random_uuid(),

  edition_id uuid not null
    references public.championship_editions(id)
    on delete restrict,

  state_id uuid not null
    references public.states(id)
    on delete restrict,

  import_job_id uuid,

  upload_method public.photo_upload_method
    not null default 'MULTIPLE_FILES',

  status public.bulk_job_status
    not null default 'DRAFT',

  total_files integer not null default 0
    check (total_files between 0 and 500),

  created_by uuid not null
    references public.profiles(id)
    on delete restrict,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  started_at timestamptz,

  completed_at timestamptz,

  error_message text,

  constraint photo_jobs_import_scope_fk
    foreign key (
      import_job_id,
      state_id,
      edition_id
    )
    references public.import_jobs(
      id,
      state_id,
      edition_id
    )
    on delete restrict,

  constraint photo_jobs_state_edition_unique
    unique (id, state_id, edition_id),

  constraint photo_jobs_completion_time_check
    check (
      completed_at is null
      or started_at is null
      or completed_at >= started_at
    )
);


-- ============================================================
-- 5. PHOTO UPLOAD JOB ITEMS
-- ============================================================

create table public.photo_upload_job_items (
  id uuid primary key default gen_random_uuid(),

  photo_upload_job_id uuid not null,

  state_id uuid not null,

  edition_id uuid not null,

  participant_id uuid,

  original_filename text not null
    check (length(trim(original_filename)) > 0),

  content_type text,

  file_size bigint
    check (file_size > 0),

  file_hash text
    check (
      file_hash is null
      or file_hash ~ '^[a-f0-9]{64}$'
    ),

  match_method public.photo_match_method,

  status public.photo_upload_item_status
    not null default 'PENDING',

  storage_path text,

  error_message text,

  retry_count integer not null default 0
    check (retry_count >= 0),

  uploaded_at timestamptz,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  constraint photo_items_job_scope_fk
    foreign key (
      photo_upload_job_id,
      state_id,
      edition_id
    )
    references public.photo_upload_jobs(
      id,
      state_id,
      edition_id
    )
    on delete restrict,

  constraint photo_items_participant_scope_fk
    foreign key (
      participant_id,
      state_id,
      edition_id
    )
    references public.participants(
      id,
      state_id,
      edition_id
    )
    on delete restrict,

  constraint photo_items_matching_check
    check (
      status not in (
        'MATCHED',
        'UPLOADING',
        'UPLOADED'
      )
      or (
        participant_id is not null
        and match_method is not null
      )
    ),

  constraint photo_items_uploaded_check
    check (
      status <> 'UPLOADED'
      or (
        storage_path is not null
        and uploaded_at is not null
      )
    )
);


-- ============================================================
-- 6. UNIQUE PHOTO ASSIGNMENT
-- ============================================================

create unique index photo_job_unique_assignment
on public.photo_upload_job_items (
  photo_upload_job_id,
  participant_id
)
where participant_id is not null
  and status in (
    'MATCHED',
    'UPLOADING',
    'UPLOADED'
  );


-- ============================================================
-- 7. DATABASE INDEXES
-- Each index is declared exactly once.
-- ============================================================

create index import_jobs_state_idx
on public.import_jobs(
  state_id,
  created_at desc
);

create index import_jobs_status_idx
on public.import_jobs(status);

create index import_jobs_edition_idx
on public.import_jobs(edition_id);

create index import_rows_job_status_idx
on public.import_job_rows(
  import_job_id,
  status
);

create index import_rows_participant_idx
on public.import_job_rows(participant_id);

create index import_rows_filename_idx
on public.import_job_rows(
  import_job_id,
  passport_filename
);

create index photo_jobs_state_idx
on public.photo_upload_jobs(
  state_id,
  created_at desc
);

create index photo_jobs_status_idx
on public.photo_upload_jobs(status);

create index photo_jobs_edition_idx
on public.photo_upload_jobs(edition_id);

create index photo_jobs_import_idx
on public.photo_upload_jobs(import_job_id);

create index photo_items_job_status_idx
on public.photo_upload_job_items(
  photo_upload_job_id,
  status
);

create index photo_items_participant_idx
on public.photo_upload_job_items(participant_id);


-- ============================================================
-- 8. AUTOMATIC TIMESTAMP TRIGGERS
-- ============================================================

create trigger import_jobs_updated_at
before update on public.import_jobs
for each row
execute function public.set_updated_at();

create trigger import_job_rows_updated_at
before update on public.import_job_rows
for each row
execute function public.set_updated_at();

create trigger photo_upload_jobs_updated_at
before update on public.photo_upload_jobs
for each row
execute function public.set_updated_at();

create trigger photo_upload_items_updated_at
before update on public.photo_upload_job_items
for each row
execute function public.set_updated_at();


-- ============================================================
-- 9. ENABLE ROW LEVEL SECURITY
-- ============================================================

alter table public.import_jobs
enable row level security;

alter table public.import_job_rows
enable row level security;

alter table public.photo_upload_jobs
enable row level security;

alter table public.photo_upload_job_items
enable row level security;


-- ============================================================
-- 10. RESTRICT DIRECT DATABASE ACCESS
-- Policies and controlled RPCs follow in Phase 3.7.2.
-- ============================================================

revoke all on table
  public.import_jobs,
  public.import_job_rows,
  public.photo_upload_jobs,
  public.photo_upload_job_items
from public, anon, authenticated;


-- ============================================================
-- 11. TABLE DOCUMENTATION
-- ============================================================

comment on table public.import_jobs is
'Tracks state and edition scoped bulk participant registration jobs.';

comment on table public.import_job_rows is
'Tracks individual spreadsheet rows, validation results and passport filename mappings.';

comment on table public.photo_upload_jobs is
'Tracks bulk passport photograph uploads using multiple files, folders or optional ZIP archives.';

comment on table public.photo_upload_job_items is
'Tracks individual photograph assignments, upload progress and retry information.';

comment on column public.import_job_rows.passport_filename is
'Optional original photograph filename supplied in the registration spreadsheet.';

comment on column public.photo_upload_job_items.file_hash is
'SHA-256 hash of photograph content used for duplicate detection and integrity checks.';


-- ============================================================
-- END OF PHASE 3.7.1
-- ============================================================
