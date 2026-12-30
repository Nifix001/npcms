begin;

-- =====================================================
-- NPCMS PHASE 3.13.3
-- SECURE DASHBOARD FILTER OPTIONS
-- =====================================================

create function public.get_dashboard_filter_options()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_state_id uuid;
    v_role text;
    v_current_edition_id uuid;
    v_editions jsonb;
    v_states jsonb;
begin

    -- Reuse existing dashboard authorization.

    v_state_id :=
        private.resolve_dashboard_scope(null);

    v_role :=
        private.current_admin_role()::text;

    -- Resolve current championship.

    select e.id
    into v_current_edition_id
    from public.championship_editions e
    where e.is_current = true;

    -- Retrieve championship edition options.

    select coalesce(
        jsonb_agg(
            jsonb_build_object(
                'id', e.id,
                'name', e.name,
                'year', e.year,
                'status', e.status::text,
                'isCurrent', e.is_current
            )
            order by
                e.is_current desc,
                e.year desc,
                e.name asc,
                e.id asc
        ),
        '[]'::jsonb
    )
    into v_editions
    from public.championship_editions e;

    -- National administrators receive state options.
    -- State administrators receive their assigned state only.

    select coalesce(
        jsonb_agg(
            jsonb_build_object(
                'id', s.id,
                'name', s.name,
                'isActive', s.is_active
            )
            order by s.name asc, s.id asc
        ),
        '[]'::jsonb
    )
    into v_states
    from public.states s
    where
        v_state_id is null
        or s.id = v_state_id;

    return jsonb_build_object(
        'canSelectState',
            v_role in (
                'SUPER_ADMIN',
                'NATIONAL_ADMIN'
            ),

        'assignedStateId',
            v_state_id,

        'currentEditionId',
            v_current_edition_id,

        'editions',
            v_editions,

        'states',
            v_states
    );

end;
$$;


-- Restrict execution to authenticated users.

revoke all on function
public.get_dashboard_filter_options()
from public, anon, authenticated, service_role;

grant execute on function
public.get_dashboard_filter_options()
to authenticated;

commit;