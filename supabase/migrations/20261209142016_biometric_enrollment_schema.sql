-- =====================================================
-- PHASE 3.6.1: BIOMETRIC ENROLMENT DATABASE SCHEMA
-- =====================================================

-- One active enrolment record per participant.
-- Overall biometric status remains on participants.biometric_status.

create table public.participant_biometric_enrollments (
  id uuid primary key default gen_random_uuid(),

  participant_id uuid not null,
  state_id uuid not null,

  created_by uuid not null
    references public.profiles(id) on delete restrict,

  updated_by uuid not null
    references public.profiles(id) on delete restrict,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  archived_at timestamptz,

  constraint participant_biometric_enrollments_participant_state_fk
    foreign key (participant_id, state_id)
    references public.participants(id, state_id)
    on delete restrict,

  constraint participant_biometric_enrollments_id_state_unique
    unique (id, state_id)
);

create unique index participant_biometric_enrollments_active_participant_idx
on public.participant_biometric_enrollments(participant_id)
where archived_at is null;

create index participant_biometric_enrollments_state_idx
on public.participant_biometric_enrollments(state_id);


-- Individual thumb capture attempts.
-- Historical captures are retained; a new successful capture
-- supersedes the previous current capture for that thumb.

create table public.participant_biometric_captures (
  id uuid primary key default gen_random_uuid(),

  enrollment_id uuid not null,
  state_id uuid not null,

  thumb_position text not null
    check (thumb_position in ('LEFT', 'RIGHT')),

  capture_status text not null
    check (capture_status in ('CAPTURED', 'FAILED')),

  capture_source text not null
    check (capture_source in ('HARDWARE', 'SIMULATED')),

  quality smallint
    check (quality between 0 and 100),

  device_id text,

  captured_by uuid not null
    references public.profiles(id) on delete restrict,

  captured_at timestamptz not null default now(),

  is_current boolean not null default true,

  created_at timestamptz not null default now(),

  archived_at timestamptz,

  constraint participant_biometric_captures_enrollment_state_fk
    foreign key (enrollment_id, state_id)
    references public.participant_biometric_enrollments(id, state_id)
    on delete restrict,

  constraint participant_biometric_captures_current_status_check
    check (not is_current or capture_status = 'CAPTURED')
);

create unique index participant_biometric_captures_current_thumb_idx
on public.participant_biometric_captures(enrollment_id, thumb_position)
where is_current = true
  and archived_at is null;

create index participant_biometric_captures_enrollment_history_idx
on public.participant_biometric_captures(
  enrollment_id,
  thumb_position,
  captured_at desc
);

create index participant_biometric_captures_state_idx
on public.participant_biometric_captures(state_id);


-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table public.participant_biometric_enrollments
enable row level security;

alter table public.participant_biometric_captures
enable row level security;

create policy "Administrators read authorized biometric enrollments"
on public.participant_biometric_enrollments
for select
to authenticated
using (private.can_access_state(state_id));

create policy "Administrators read authorized biometric captures"
on public.participant_biometric_captures
for select
to authenticated
using (private.can_access_state(state_id));


-- No direct browser writes. Future biometric workflows
-- will use controlled server-side operations.

revoke all on table public.participant_biometric_enrollments
from public, anon, authenticated;

revoke all on table public.participant_biometric_captures
from public, anon, authenticated;

grant select on table public.participant_biometric_enrollments
to authenticated;

grant select on table public.participant_biometric_captures
to authenticated;
