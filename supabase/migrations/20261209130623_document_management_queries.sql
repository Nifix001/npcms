begin;

create or replace function public.get_document_management_participants(
  p_search text default '',
  p_state_code text default null,
  p_document_filter text default 'all',
  p_page integer default 1,
  p_page_size integer default 10
)
returns table (
  participant_id uuid,
  registration_id text,
  surname text,
  first_name text,
  other_names text,
  state_id uuid,
  state_code text,
  state_name text,
  school_name text,
  verification_status text,
  passport_photo_document_id uuid,
  signed_form_document_id uuid,
  exemption_evidence_count bigint,
  total_count bigint
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_admin_state_id uuid;
  v_edition_id uuid;
  v_search text := lower(btrim(coalesce(p_search, '')));
  v_state_code text := upper(nullif(btrim(coalesce(p_state_code, '')), ''));
begin
  if v_user_id is null then
    raise exception 'Authentication required'
      using errcode = '28000';
  end if;

  if coalesce(private.is_active_admin(), false) is not true then
    raise exception 'An active administrator account is required'
      using errcode = '42501';
  end if;

  if p_page is null or p_page < 1 or p_page > 100000
     or p_page_size is null or p_page_size < 1
     or p_page_size > 100 then
    raise exception 'Invalid pagination values';
  end if;

  if char_length(v_search) > 100 then
    raise exception 'Search query is too long';
  end if;

  if p_document_filter is null or p_document_filter not in (
    'all',
    'uploaded',
    'missing',
    'exemption'
  ) then
    raise exception 'Invalid document filter';
  end if;

  select m.role, m.state_id
    into v_role, v_admin_state_id
  from public.admin_memberships as m
  where m.user_id = v_user_id
    and m.is_active = true;

  if v_role is null then
    raise exception 'Active administrator membership not found'
      using errcode = '42501';
  end if;

  if v_role = 'STATE_ADMIN' then
    if v_admin_state_id is null then
      raise exception 'State administrator has no assigned state'
        using errcode = '42501';
    end if;

    -- A state administrator cannot select another state.
    v_state_code := null;
  end if;

  select e.id
    into v_edition_id
  from public.championship_editions as e
  where e.is_current = true
  limit 1;

  if v_edition_id is null then
    return;
  end if;

  return query
  with candidates as (
    select
      p.id as participant_id,
      p.registration_id,
      p.surname,
      p.first_name,
      p.other_names,
      p.state_id,
      s.code as state_code,
      s.name as state_name,
      coalesce(sch.name, '') as school_name,
      p.verification_status::text as verification_status,
      photo.id as passport_photo_document_id,
      signed_form.id as signed_form_document_id,
      evidence.document_count as exemption_evidence_count,
      p.created_at
    from public.participants as p
    join public.states as s
      on s.id = p.state_id
    left join public.schools as sch
      on sch.id = p.school_id

    left join lateral (
      select d.id
      from public.participant_documents as d
      where d.participant_id = p.id
        and d.document_type = 'PASSPORT_PHOTO'
        and d.upload_status = 'READY'
        and d.is_current = true
        and d.storage_deleted_at is null
      order by d.uploaded_at desc
      limit 1
    ) as photo on true

    left join lateral (
      select d.id
      from public.participant_documents as d
      where d.participant_id = p.id
        and d.document_type = 'SIGNED_REGISTRATION_FORM'
        and d.upload_status = 'READY'
        and d.is_current = true
        and d.storage_deleted_at is null
      limit 1
    ) as signed_form on true

    left join lateral (
      select count(*)::bigint as document_count
      from public.participant_documents as d
      where d.participant_id = p.id
        and d.document_type = 'BIOMETRIC_EXEMPTION_EVIDENCE'
        and d.upload_status = 'READY'
        and d.is_current = true
        and d.storage_deleted_at is null
    ) as evidence on true

    where p.edition_id = v_edition_id
      and p.deleted_at is null
      and s.is_active = true
      and private.can_access_state(p.state_id)
      and (
        v_role <> 'STATE_ADMIN'
        or p.state_id = v_admin_state_id
      )
      and (
        v_state_code is null
        or s.code = v_state_code
      )
      and (
        v_search = ''
        or strpos(
          lower(concat_ws(
            ' ',
            p.registration_id,
            p.surname,
            p.first_name,
            p.other_names,
            p.search_text,
            sch.name,
            s.name
          )),
          v_search
        ) > 0
      )
  )
  select
    c.participant_id,
    c.registration_id,
    c.surname,
    c.first_name,
    c.other_names,
    c.state_id,
    c.state_code,
    c.state_name,
    c.school_name,
    c.verification_status,
    c.passport_photo_document_id,
    c.signed_form_document_id,
    c.exemption_evidence_count,
    count(*) over () as total_count
  from candidates as c
  where
    p_document_filter = 'all'
    or (
      p_document_filter = 'uploaded'
      and c.signed_form_document_id is not null
    )
    or (
      p_document_filter = 'missing'
      and c.signed_form_document_id is null
    )
    or (
      p_document_filter = 'exemption'
      and c.exemption_evidence_count > 0
    )
  order by c.created_at desc, c.participant_id desc
  limit p_page_size
  offset (p_page - 1) * p_page_size;
end;
$function$;


create or replace function public.get_document_management_summary()
returns table (
  total_participants bigint,
  signed_form_participants bigint,
  missing_signed_form_participants bigint,
  exemption_evidence_participants bigint
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required'
      using errcode = '28000';
  end if;

  if coalesce(private.is_active_admin(), false) is not true then
    raise exception 'An active administrator account is required'
      using errcode = '42501';
  end if;

  return query
  with scoped_participants as (
    select p.id
    from public.participants as p
    join public.states as s
      on s.id = p.state_id
    join public.championship_editions as e
      on e.id = p.edition_id
     and e.is_current = true
    where p.deleted_at is null
      and s.is_active = true
      and private.can_access_state(p.state_id)
  ),
  participant_counts as (
    select
      count(*)::bigint as total_count,

      count(*) filter (
        where exists (
          select 1
          from public.participant_documents as d
          where d.participant_id = sp.id
            and d.document_type = 'SIGNED_REGISTRATION_FORM'
            and d.upload_status = 'READY'
            and d.is_current = true
            and d.storage_deleted_at is null
        )
      )::bigint as signed_count,

      count(*) filter (
        where exists (
          select 1
          from public.participant_documents as d
          where d.participant_id = sp.id
            and d.document_type = 'BIOMETRIC_EXEMPTION_EVIDENCE'
            and d.upload_status = 'READY'
            and d.is_current = true
            and d.storage_deleted_at is null
        )
      )::bigint as evidence_count

    from scoped_participants as sp
  )
  select
    total_count,
    signed_count,
    greatest(0, total_count - signed_count),
    evidence_count
  from participant_counts;
end;
$function$;


revoke all on function public.get_document_management_participants(
  text, text, text, integer, integer
) from public, anon;

revoke all on function public.get_document_management_summary()
  from public, anon;

grant execute on function public.get_document_management_participants(
  text, text, text, integer, integer
) to authenticated;

grant execute on function public.get_document_management_summary()
  to authenticated;



-- Return document metadata for current and replaced document history.
-- Historical file contents remain inaccessible through the signed-URL action.
create or replace function public.get_participant_document_history(
  p_participant_id uuid default null,
  p_page integer default 1,
  p_page_size integer default 10
)
returns table (
  document_id uuid,
  participant_id uuid,
  registration_id text,
  document_type text,
  file_name text,
  content_type text,
  size_bytes bigint,
  uploaded_at timestamptz,
  uploaded_by_name text,
  is_current boolean,
  replaced_at timestamptz,
  storage_deleted_at timestamptz,
  total_count bigint
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required'
      using errcode = '28000';
  end if;

  if coalesce(private.is_active_admin(), false) is not true then
    raise exception 'An active administrator account is required'
      using errcode = '42501';
  end if;

  if p_page is null or p_page < 1 or p_page > 100000
     or p_page_size is null or p_page_size < 1
     or p_page_size > 100 then
    raise exception 'Invalid pagination values';
  end if;

  return query
  select
    d.id,
    d.participant_id,
    p.registration_id,
    d.document_type,
    d.file_name,
    d.content_type,
    d.size_bytes,
    d.uploaded_at,
    coalesce(pr.full_name, 'Unknown administrator'),
    d.is_current,
    d.replaced_at,
    d.storage_deleted_at,
    count(*) over () as total_count
  from public.participant_documents as d
  join public.participants as p
    on p.id = d.participant_id
   and p.state_id = d.state_id
  left join public.profiles as pr
    on pr.id = d.uploaded_by
  where d.document_type in (
      'SIGNED_REGISTRATION_FORM',
      'BIOMETRIC_EXEMPTION_EVIDENCE'
    )
    and d.upload_status = 'READY'
    and p.deleted_at is null
    and private.can_access_state(d.state_id)
    and (
      p_participant_id is null
      or d.participant_id = p_participant_id
    )
  order by d.uploaded_at desc, d.id desc
  limit p_page_size
  offset (p_page - 1) * p_page_size;
end;
$function$;

revoke all on function public.get_participant_document_history(
  uuid, integer, integer
) from public, anon;

grant execute on function public.get_participant_document_history(
  uuid, integer, integer
) to authenticated;

commit;
