-- Atomic increment-and-read for the rate limiter, avoiding the
-- select-then-upsert race a plain application-side check/increment would have.
create or replace function rag_demo.increment_rate_limit(
  p_ip_hash text,
  p_window_start timestamptz
)
returns integer
language sql
security definer
set search_path = rag_demo, pg_temp
as $$
  insert into rag_demo.rate_limit_events (ip_hash, window_start, request_count)
  values (p_ip_hash, p_window_start, 1)
  on conflict (ip_hash, window_start)
  do update set request_count = rag_demo.rate_limit_events.request_count + 1,
                updated_at = now()
  returning request_count;
$$;

revoke execute on function rag_demo.increment_rate_limit(text, timestamptz) from public;
grant execute on function rag_demo.increment_rate_limit(text, timestamptz) to service_role;
