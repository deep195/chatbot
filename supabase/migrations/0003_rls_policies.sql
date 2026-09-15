-- RLS: public read on non-sensitive, portfolio-visible tables; zero anon
-- access on rate_limit_events; all writes go through the service-role key
-- from trusted server contexts only (ingestion/seed scripts, /api/chat, the
-- eval harness), which bypasses RLS by design.

grant usage on schema rag_demo to anon, authenticated;

alter table rag_demo.story_chunks enable row level security;
alter table rag_demo.personas enable row level security;
alter table rag_demo.eval_cases enable row level security;
alter table rag_demo.eval_runs enable row level security;
alter table rag_demo.eval_results enable row level security;
alter table rag_demo.rate_limit_events enable row level security;

create policy "public read" on rag_demo.story_chunks for select using (true);
create policy "public read" on rag_demo.personas for select using (true);
create policy "public read" on rag_demo.eval_cases for select using (true);
create policy "public read" on rag_demo.eval_runs for select using (true);
create policy "public read" on rag_demo.eval_results for select using (true);

grant select on rag_demo.story_chunks to anon, authenticated;
grant select on rag_demo.personas to anon, authenticated;
grant select on rag_demo.eval_cases to anon, authenticated;
grant select on rag_demo.eval_runs to anon, authenticated;
grant select on rag_demo.eval_results to anon, authenticated;

-- rate_limit_events: no anon/authenticated grants at all, no policies.
-- Only the service-role key (used inside /api/chat, never exposed to the
-- browser) can read/write this table.

-- match_story_chunks: retrieval is always server-side, so only service_role
-- may execute it. Revoke the default PUBLIC execute grant Postgres applies
-- to new functions, then grant explicitly.
revoke execute on function rag_demo.match_story_chunks(vector, int, float) from public;
grant execute on function rag_demo.match_story_chunks(vector, int, float) to service_role;
