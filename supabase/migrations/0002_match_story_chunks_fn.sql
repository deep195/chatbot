-- Cosine-similarity retrieval RPC. Restricted to service_role only (see
-- 0003_rls_policies.sql) so retrieval always happens server-side and a client
-- can never pull raw story chunks directly, bypassing persona gating.
create or replace function rag_demo.match_story_chunks(
  query_embedding vector(1536),
  match_count int default 6,
  min_similarity float default 0.0
)
returns table (
  id bigint,
  chapter smallint,
  content text,
  subplot_tags text[],
  sensitivity text,
  similarity float
)
language sql stable
as $$
  select
    sc.id,
    sc.chapter,
    sc.content,
    sc.subplot_tags,
    sc.sensitivity,
    1 - (sc.embedding <=> query_embedding) as similarity
  from rag_demo.story_chunks sc
  where 1 - (sc.embedding <=> query_embedding) >= min_similarity
  order by sc.embedding <=> query_embedding
  limit match_count;
$$;
