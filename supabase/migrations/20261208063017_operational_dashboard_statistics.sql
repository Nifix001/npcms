create or replace function public.get_dashboard_statistics(
  p_edition_id uuid,
  p_state_id uuid default null
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$

  select jsonb_build_object(

    'totalParticipants', (
      select count(*)
      from public.participants
      where edition_id = p_edition_id
        and deleted_at is null
        and (
          p_state_id is null
          or state_id = p_state_id
        )
    ),

    'totalSchools', (
      select count(*)
      from public.schools
      where deleted_at is null
        and (
          p_state_id is null
          or state_id = p_state_id
        )
    ),

    'verifiedParticipants', (
      select count(*)
      from public.participants
      where edition_id = p_edition_id
        and deleted_at is null
        and verification_status = 'VERIFIED'
        and (
          p_state_id is null
          or state_id = p_state_id
        )
    ),

    'pendingParticipants', (
      select count(*)
      from public.participants
      where edition_id = p_edition_id
        and deleted_at is null
        and verification_status in (
          'PENDING',
          'CORRECTION_REQUIRED'
        )
        and (
          p_state_id is null
          or state_id = p_state_id
        )
    ),

    'rejectedParticipants', (
      select count(*)
      from public.participants
      where edition_id = p_edition_id
        and deleted_at is null
        and verification_status = 'REJECTED'
        and (
          p_state_id is null
          or state_id = p_state_id
        )
    )

  );

$$;

revoke all on function
  public.get_dashboard_statistics(uuid, uuid)
from public, anon, authenticated;

grant execute on function
  public.get_dashboard_statistics(uuid, uuid)
to authenticated;