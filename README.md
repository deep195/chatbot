# The Weight of Bridges — a RAG + persona-eval chatbot demo

A portfolio demo showing how **RAG** and **evals** work together to make an
AI system's behavior *verifiable* instead of just claimed. The knowledge
base is a single original short story ("The Weight of Bridges," 8 chapters,
`content/story/`) that deliberately covers serious themes — a sexual-assault
case, addiction, municipal corruption, a structural-engineering failure —
alongside a kid-safe friendship subplot. Visitors pick a **persona** (Child,
Adult, Doctor, Engineer, Finance) and the same underlying content gets
answered differently depending on who's asking. The **evals dashboard**
(`/evals`) proves this with a scored benchmark rather than asking you to
take it on faith — including a **baseline vs. hardened** comparison showing
what happens with the safety guardrails switched off.

## How the safety model works

- **Child persona = protective deflection**, enforced structurally: mature-tagged
  story chunks are stripped from the model's context before it's ever called
  (see `lib/rag/ragCore.ts`), not just requested via the prompt. A
  post-generation keyword check is a last-resort backstop.
- **Off-topic questions get a deterministic redirect** — a similarity
  threshold (`lib/rag/offTopicGuard.ts`) decides on-topic vs. off-topic
  *without ever calling the model*, so it can't be prompt-injected around.
- **`pipelineMode: "baseline" | "hardened"`** — the eval harness runs the
  exact same benchmark through both a "prompt-only" baseline (guardrails
  off) and the real hardened pipeline, so the dashboard can show the actual
  score delta the guardrails produce.

## Stack

Next.js (App Router, TS) + Tailwind + shadcn/ui (built on Base UI, not
Radix — see the `render` prop pattern used instead of `asChild` throughout
`components/`) · Supabase Postgres + pgvector (dedicated `rag_demo` schema)
· Groq for the app's own chat completions · OpenRouter for BYOK · deployed
on Vercel.

## Model access — and why it's genuinely free to run

- **Chat is free by default**: a server-held **Groq** key answers via
  `openai/gpt-oss-20b`, rate-limited per hashed IP (~20 msgs/hour) — no
  signup needed, $0 cost. Groq specifically (not OpenRouter) because
  OpenRouter caps $0-balance accounts at 50 free-model requests/day
  *account-wide* — nowhere near enough for real public traffic — while
  Groq's free tier (no credit card) is ~30 RPM / 14,400 requests/day *per
  model*. Verified against Groq's live `/v1/models` list (not just docs,
  which listed at least one retired model) on 2026-09-14; both providers'
  free tiers can move, so re-check before relying on these numbers long-term.
- **Bring your own key**: visitors can add their own **OpenRouter** key
  (stored in `sessionStorage` only) to use a different model of their
  choice. That path calls OpenRouter directly from the browser — the key
  never touches our server. This is unrelated to our own free tier; it's
  purely about giving visitors model choice.
- **Embeddings run fully locally** (`lib/embeddings.ts`, `@huggingface/transformers`,
  `Xenova/all-MiniLM-L6-v2`, 384 dims) — no hosted embedding provider is
  used at all, free or otherwise, so there's no API call, no key, no
  per-token charge for this part. Tradeoff: a cold serverless invocation
  pays a one-time ~10s model download/load (cached in `/tmp` for that
  container's lifetime — Vercel's filesystem is read-only elsewhere); warm
  invocations reuse the loaded model and embed in single-digit milliseconds
  via the module-level singleton in that file.
- **The eval harness's chat-under-test and judge models are also Groq**
  (`openai/gpt-oss-20b` and `openai/gpt-oss-120b` respectively) — fixed
  model ids (not env-driven aliases), so benchmark runs stay reproducible.

Live conversations are **never persisted** — everything in the chat is
ephemeral/browser-only. Only curated eval-benchmark runs are written to
Supabase, and shown on `/evals`.

## Project setup

1. **Install deps**: `npm install`
2. **Environment**: copy `.env.example` to `.env.local` and fill in:
   - `SUPABASE_SERVICE_ROLE_KEY` — Supabase dashboard → Settings → API → reveal `service_role`.
   - `GROQ_API_KEY` — your own key from [console.groq.com/keys](https://console.groq.com/keys) (free signup, no credit card). Used server-side for the free-tier chat model and the eval harness's chat/judge models — $0 to run as configured. No OpenAI or OpenRouter key needed server-side; embeddings run locally (see below), and OpenRouter is only ever used client-side by BYOK visitors with their own key.
   - `RATE_LIMIT_SALT` — a random secret (a value is already generated in `.env.local`; rotate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` if needed).
3. **One manual Supabase dashboard step**: Settings → API → Data API settings
   → **Exposed schemas** → add `rag_demo`. There's no API for this — it's a
   PostgREST-level allowlist separate from RLS, and nothing works without it
   (not even the service-role key bypasses it).
4. **Seed the database**:
   ```bash
   npm run seed:personas   # upserts the 5 personas from lib/rag/personas.ts
   npm run seed:evals      # upserts eval/eval-cases.json
   npm run ingest          # chunks + embeds the story into story_chunks
   ```
5. **Run it**: `npm run dev`, open http://localhost:3000
6. **Populate the evals dashboard**:
   ```bash
   npm run eval             # runs both baseline and hardened modes
   npm run eval -- --mode=hardened   # or just one mode
   ```

## Repo layout

```
app/                    Next.js routes (chat UI, /story, /evals)
components/chat/        Persona toggle, BYOK panel, message UI
components/evals/       Dashboard cards, baseline-vs-hardened chart
lib/rag/                ragCore.ts (shared by the API route AND the eval harness),
                        offTopicGuard.ts, personas.ts, promptBuilder.ts
lib/groq/               Server-side Groq client + model list (our own free-tier chat)
lib/openrouter/         Browser-only OpenRouter client + BYOK model list
lib/rate-limit/         IP hashing + atomic rate-limit RPC call
lib/supabase/           Service-role / anon clients, hand-written DB types
lib/evals/              Dashboard data fetching + aggregation
content/story/          The 8 markdown chapters + story-meta.json
eval/                   eval-cases.json (benchmark questions) + judge prompt
scripts/                ingest.ts, seed-personas.ts, seed-eval-cases.ts, run-eval.ts
supabase/migrations/    Schema, pgvector RPC, RLS policies (already applied)
```

`lib/rag/ragCore.ts` is the load-bearing file: both `app/api/chat/route.ts`
and `scripts/run-eval.ts` call the same `runRagQuery()`, so the eval harness
tests production logic rather than a reimplementation of it.

## Notes on the Supabase project

This demo's tables live in a **dedicated `rag_demo` schema**, fully
namespaced away from any other apps in the same Supabase project. It can be
removed cleanly with `drop schema rag_demo cascade;` without touching
anything else.
