begin;

set local statement_timeout = '30s';

set local role authenticated;

select set_config(
    'request.jwt.claims',

    jsonb_build_object(
        'sub',
        'REPLACE_WITH_NATIONAL_ADMIN_UUID',

        'role',
        'authenticated'
    )::text,

    true
);

select set_config(
    'request.jwt.claim.sub',

    'REPLACE_WITH_NATIONAL_ADMIN_UUID',

    true
);


-- =====================================================
-- FILTER OPTIONS
-- =====================================================

explain (
    analyze,
    buffers,
    timing,
    summary
)

select public.get_dashboard_filter_options();


-- =====================================================
-- MAIN ANALYTICS
-- =====================================================

explain (
    analyze,
    buffers,
    timing,
    summary
)

select public.get_dashboard_analytics(

    'bd976438-b326-470a-a312-5a93d5a0d889',

    null
);


-- =====================================================
-- REGISTRATION TRENDS
-- =====================================================

explain (
    analyze,
    buffers,
    timing,
    summary
)

select public.get_dashboard_registration_trends(

    'bd976438-b326-470a-a312-5a93d5a0d889',

    null,

    90,

    'WEEKLY'
);


-- =====================================================
-- COMPLIANCE ANALYTICS
-- =====================================================

explain (
    analyze,
    buffers,
    timing,
    summary
)

select public.get_dashboard_compliance_analytics(

    'bd976438-b326-470a-a312-5a93d5a0d889',

    null
);


-- =====================================================
-- PARTICIPATION BREAKDOWNS
-- =====================================================

explain (
    analyze,
    buffers,
    timing,
    summary
)

select public.get_dashboard_participation_breakdowns(

    'bd976438-b326-470a-a312-5a93d5a0d889',

    null
);


-- =====================================================
-- OPERATIONAL ACTIVITY
-- =====================================================

explain (
    analyze,
    buffers,
    timing,
    summary
)

select public.get_dashboard_operational_activity(

    'bd976438-b326-470a-a312-5a93d5a0d889',

    null
);

reset role;

rollback;