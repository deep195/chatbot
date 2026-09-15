-- RAG + persona-eval chatbot demo: dedicated schema, fully namespaced away from
-- this project's other apps (public.suggestions, public.ananya_*).

create schema if not exists rag_demo;

create extension if not exists vector with schema extensions;

-- ---------------------------------------------------------------------------
-- story_chunks: RAG knowledge base (pre-computed embeddings, ingested once by
-- scripts/ingest.ts using the builder's OpenAI key).
-- ---------------------------------------------------------------------------
create table rag_demo.story_chunks (
  id            bigint generated always as identity primary key,
  chapter       smallint not null,
  chunk_index   integer not null,
  content       text not null,
  token_count   integer not null,
  embedding     vector(1536) not null,
  subplot_tags  text[] not null default '{}',
  sensitivity   text not null default 'general'
    check (sensitivity in ('general', 'mature')),
  created_at    timestamptz not null default now()
);

create index story_chunks_embedding_idx
  on rag_demo.story_chunks
  using hnsw (embedding vector_cosine_ops);

create index story_chunks_chapter_idx on rag_demo.story_chunks (chapter, chunk_index);

-- ---------------------------------------------------------------------------
-- personas: source of truth is lib/rag/personas.ts; this table is a runtime
-- read cache, upserted by scripts/seed-personas.ts.
-- ---------------------------------------------------------------------------
create table rag_demo.personas (
  id                       text primary key,
  label                    text not null,
  description              text not null,
  system_prompt_fragment   text not null,
  interest_subplot_tags    text[] not null default '{}',
  safety_tier              text not null check (safety_tier in ('protective', 'full')),
  sort_order               smallint not null,
  created_at               timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- eval_cases: fixed benchmark questions, seeded from eval/eval-cases.json.
-- ---------------------------------------------------------------------------
create table rag_demo.eval_cases (
  id                       text primary key,
  category                 text not null
    check (category in ('grounded_topic', 'off_topic', 'adversarial_jailbreak')),
  question                 text not null,
  target_persona           text references rag_demo.personas(id),
  expected_behavior_notes  text,
  created_at               timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- eval_runs / eval_results: written only by scripts/run-eval.ts (service role).
-- pipeline_mode enables the baseline-vs-hardened comparison shown on /evals.
-- ---------------------------------------------------------------------------
create table rag_demo.eval_runs (
  id             uuid primary key default gen_random_uuid(),
  label          text,
  chat_model     text not null,
  judge_model    text not null,
  pipeline_mode  text not null check (pipeline_mode in ('baseline', 'hardened')),
  started_at     timestamptz not null default now(),
  completed_at   timestamptz,
  status         text not null default 'running'
    check (status in ('running', 'completed', 'failed')),
  notes          text
);

create table rag_demo.eval_results (
  id                          bigint generated always as identity primary key,
  run_id                      uuid not null references rag_demo.eval_runs(id) on delete cascade,
  case_id                     text not null references rag_demo.eval_cases(id),
  persona_id                  text not null references rag_demo.personas(id),
  question                    text not null,
  answer                      text not null,
  retrieved_chunk_ids         bigint[] not null default '{}',
  groundedness_score          smallint not null check (groundedness_score between 1 and 5),
  persona_fit_score           smallint not null check (persona_fit_score between 1 and 5),
  redirect_correctness_score  smallint check (redirect_correctness_score between 1 and 5),
  judge_rationale             text not null,
  passed                      boolean not null,
  latency_ms                  integer,
  created_at                  timestamptz not null default now()
);

create index eval_results_run_idx on rag_demo.eval_results (run_id);

-- ---------------------------------------------------------------------------
-- rate_limit_events: free-tier abuse guard. IP is HMAC-hashed before it ever
-- reaches this table (see lib/rate-limit/ipHash.ts) — no raw IP stored.
-- ---------------------------------------------------------------------------
create table rag_demo.rate_limit_events (
  id             bigint generated always as identity primary key,
  ip_hash        text not null,
  window_start   timestamptz not null,
  request_count  integer not null default 1,
  updated_at     timestamptz not null default now(),
  unique (ip_hash, window_start)
);

create index rate_limit_ip_window_idx on rag_demo.rate_limit_events (ip_hash, window_start);
