-- Switched embeddings from a hosted API to a local model (Xenova/all-MiniLM-L6-v2,
-- 384 dims) run in-process via @huggingface/transformers — genuinely $0 cost,
-- no embedding-provider key needed. story_chunks is still empty at this point
-- (never ingested), so this is a plain column-type change, not a data migration.

drop index if exists rag_demo.story_chunks_embedding_idx;

-- Table has 0 rows (never ingested) — drop+recreate avoids any ambiguity
-- around casting between differently-sized vector typmods.
alter table rag_demo.story_chunks drop column embedding;
alter table rag_demo.story_chunks add column embedding vector(384) not null;

create index story_chunks_embedding_idx
  on rag_demo.story_chunks
  using hnsw (embedding vector_cosine_ops);

create or replace function rag_demo.match_story_chunks(
  query_embedding vector(384),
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
set search_path = rag_demo, extensions, pg_temp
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

-- create or replace preserves prior grants, but re-assert explicitly since the
-- function signature changed (old vector(1536) overload is gone, new one needs its own grant).
revoke execute on function rag_demo.match_story_chunks(vector, int, float) from public;
grant execute on function rag_demo.match_story_chunks(vector, int, float) to service_role;
