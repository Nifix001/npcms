begin;

create table private.id_card_verification_rate_limits (
    scope text not null,

    bucket_key text not null,

    window_started_at timestamptz not null,

    request_count integer not null default 1,

    created_at timestamptz not null default now(),

    constraint id_card_verification_rate_limits_pk
        primary key (
            scope,
            bucket_key,
            window_started_at
        ),

    constraint id_card_verification_rate_limits_scope_check
        check (
            scope in (
                'GLOBAL',
                'CLIENT'
            )
        ),

    constraint id_card_verification_rate_limits_count_check
        check (
            request_count > 0
        ),

    constraint id_card_verification_rate_limits_key_check
        check (
            (
                scope = 'GLOBAL'
                and bucket_key = 'global'
            )
            or
            (
                scope = 'CLIENT'
                and bucket_key ~ '^[a-f0-9]{64}$'
            )
        )
);

create index id_card_verification_rate_limits_cleanup_idx
    on private.id_card_verification_rate_limits (
        window_started_at
    );

alter table private.id_card_verification_rate_limits
    enable row level security;

revoke all
    on private.id_card_verification_rate_limits
    from public, anon, authenticated, service_role;


-- Atomically consume a verification request.

create or replace function public.consume_id_card_verification_rate_limit(
    p_client_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_now timestamptz := clock_timestamp();

    v_window timestamptz;

    v_global_count integer;

    v_client_count integer;

    v_retry_after integer;

    v_global_limit constant integer := 1000;

    v_client_limit constant integer := 30;
begin
    if p_client_key is null
        or p_client_key !~ '^[a-f0-9]{64}$'
    then
        raise exception 'Invalid verification client key'
            using errcode = '22023';
    end if;

    v_window := to_timestamp(
        floor(
            extract(epoch from v_now) / 60
        ) * 60
    );

    v_retry_after := greatest(
        1,
        ceil(
            extract(
                epoch from (
                    v_window
                    + interval '60 seconds'
                    - v_now
                )
            )
        )::integer
    );

    -- Always acquire the global bucket first.

    insert into private.id_card_verification_rate_limits
        as rate_limit (
            scope,
            bucket_key,
            window_started_at,
            request_count
        )
    values (
        'GLOBAL',
        'global',
        v_window,
        1
    )
    on conflict (
        scope,
        bucket_key,
        window_started_at
    )
    do update
        set request_count =
            rate_limit.request_count + 1
        where rate_limit.request_count
            < v_global_limit
    returning request_count
        into v_global_count;

    if v_global_count is null then
        return jsonb_build_object(
            'allowed', false,
            'retryAfter', v_retry_after
        );
    end if;

    -- Apply the client-specific limit.

    insert into private.id_card_verification_rate_limits
        as rate_limit (
            scope,
            bucket_key,
            window_started_at,
            request_count
        )
    values (
        'CLIENT',
        p_client_key,
        v_window,
        1
    )
    on conflict (
        scope,
        bucket_key,
        window_started_at
    )
    do update
        set request_count =
            rate_limit.request_count + 1
        where rate_limit.request_count
            < v_client_limit
    returning request_count
        into v_client_count;

    if v_client_count is null then
        return jsonb_build_object(
            'allowed', false,
            'retryAfter', v_retry_after
        );
    end if;

    return jsonb_build_object(
        'allowed', true,
        'retryAfter', 0
    );
end;
$$;

revoke all
    on function public.consume_id_card_verification_rate_limit(text)
    from public, anon, authenticated, service_role;

grant execute
    on function public.consume_id_card_verification_rate_limit(text)
    to service_role;


-- Remove expired rate limit records.

create or replace function public.cleanup_id_card_verification_rate_limits()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_deleted integer;
begin
    delete from private.id_card_verification_rate_limits
    where window_started_at
        < now() - interval '24 hours';

    get diagnostics v_deleted = row_count;

    return v_deleted;
end;
$$;

revoke all
    on function public.cleanup_id_card_verification_rate_limits()
    from public, anon, authenticated, service_role;

grant execute
    on function public.cleanup_id_card_verification_rate_limits()
    to service_role;

commit;