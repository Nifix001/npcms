-- 1. Confirm rate limit table RLS.

select
    schemaname,
    tablename,
    rowsecurity
from pg_tables
where schemaname = 'private'
and tablename =
    'id_card_verification_rate_limits';


-- 2. Anonymous users must not be
-- able to execute privileged functions.

select
    has_function_privilege(
        'anon',
        'public.consume_id_card_verification_rate_limit(text)',
        'EXECUTE'
    ) as anon_rate_limit_access,

    has_function_privilege(
        'anon',
        'public.verify_id_card_credential(text)',
        'EXECUTE'
    ) as anon_verification_rpc_access,

    has_function_privilege(
        'authenticated',
        'public.consume_id_card_verification_rate_limit(text)',
        'EXECUTE'
    ) as authenticated_rate_limit_access;


-- 3. Service role must have access.

select
    has_function_privilege(
        'service_role',
        'public.consume_id_card_verification_rate_limit(text)',
        'EXECUTE'
    ) as service_rate_limit_access,

    has_function_privilege(
        'service_role',
        'public.verify_id_card_credential(text)',
        'EXECUTE'
    ) as service_verification_access,

    has_function_privilege(
        'service_role',
        'public.cleanup_id_card_verification_rate_limits()',
        'EXECUTE'
    ) as service_cleanup_access;


-- 4. Rate limit table permissions.

select
    role_name,

    has_table_privilege(
        role_name,
        'private.id_card_verification_rate_limits',
        'SELECT'
    ) as can_select,

    has_table_privilege(
        role_name,
        'private.id_card_verification_rate_limits',
        'INSERT'
    ) as can_insert,

    has_table_privilege(
        role_name,
        'private.id_card_verification_rate_limits',
        'UPDATE'
    ) as can_update

from (
    values
        ('anon'),
        ('authenticated'),
        ('service_role')
) as roles(role_name);


-- 5. Rate limit aggregate statistics.
-- No client identifiers are returned.

select
    scope,
    count(*) as bucket_count,
    sum(request_count) as request_count
from private.id_card_verification_rate_limits
group by scope;


-- 6. Detect counters exceeding their limits.

select count(*) as invalid_rate_limit_buckets
from private.id_card_verification_rate_limits
where (
    scope = 'GLOBAL'
    and request_count > 1000
)
or (
    scope = 'CLIENT'
    and request_count > 30
);


-- 7. Detect active cards without
-- usable credentials.

select count(*) as active_cards_without_credentials
from public.participant_id_cards as card
left join private.id_card_credentials as credential
    on credential.card_id = card.id
where card.status = 'ACTIVE'
and card.expires_at > now()
and (
    credential.card_id is null
    or credential.revoked_at is not null
);


-- 8. Count expired rate limit records.

select count(*) as expired_rate_limit_records
from private.id_card_verification_rate_limits
where window_started_at
    < now() - interval '24 hours';