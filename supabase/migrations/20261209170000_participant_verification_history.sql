begin;

-- =====================================================
-- NPCMS PHASE 3.6.5
-- PARTICIPANT VERIFICATION HISTORY
-- =====================================================

-- Preserve every completed verification decision.
-- participants.verification_status remains the current status.

create table public.participant_verification_history (
  id uuid primary key default gen_random_uuid(),

  participant_id uuid not null,
  state_id uuid not null,

  previous_status public.verification_status not null,

  decision public.verification_status not null
    check (
      decision in (
        'VERIFIED',
        'REJECTED',
        'CORRECTION_REQUIRED'
      )
    ),

  remarks text,

  reviewed_by uuid not null
    references public.profiles(id)
    on delete restrict,

  reviewed_at timestamptz not null default now(),

  created_at timestamptz not null default now(),

  constraint participant_verification_history_participant_fk
    foreign key (participant_id, state_id)
    references public.participants(id, state_id)
    on delete restrict,

  constraint participant_verification_history_remarks_length
    check (
      remarks is null
      or char_length(btrim(remarks)) between 1 and 2000
    ),

  constraint participant_verification_history_remarks_required
    check (
      decision = 'VERIFIED'
      or (
        remarks is not null
        and char_length(btrim(remarks)) between 1 and 2000
      )
    )
);

-- Efficient participant history retrieval.
create index participant_verification_history_participant_idx
on public.participant_verification_history (
  participant_id,
  reviewed_at desc
);

-- Efficient state-scoped history queries.
create index participant_verification_history_state_idx
on public.participant_verification_history (
  state_id,
  reviewed_at desc
);

-- Efficient administrator audit queries.
create index participant_verification_history_reviewer_idx
on public.participant_verification_history (
  reviewed_by,
  reviewed_at desc
);

alter table public.participant_verification_history
enable row level security;

create policy "Administrators read authorized verification history"
on public.participant_verification_history
for select
to authenticated
using (
  private.can_access_state(state_id)
);

-- Authenticated clients may read authorized history only.
-- Future transactional SECURITY DEFINER RPCs will create records.
revoke all on table public.participant_verification_history
from public, anon, authenticated;

grant select on table public.participant_verification_history
to authenticated;

commit;
