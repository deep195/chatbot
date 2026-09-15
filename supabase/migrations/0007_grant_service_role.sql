-- Bug fix: service_role bypasses RLS but still needs schema/table privilege
-- grants like any other role — 0003 only granted usage/select to anon and
-- authenticated, so writes (and even reads) via the service-role key were
-- failing with "permission denied for schema rag_demo".
grant usage on schema rag_demo to service_role;
grant all on all tables in schema rag_demo to service_role;
grant all on all sequences in schema rag_demo to service_role;
