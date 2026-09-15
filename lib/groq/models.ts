/**
 * Groq powers every server-side chat completion this app makes on its own
 * behalf: the free-tier default for visitors, and both the "chat model
 * under test" and the judge in the eval harness. Chosen over OpenRouter's
 * free models because Groq's free tier (no credit card) is ~30 RPM / 14,400
 * requests per day *per model* — OpenRouter's $0-balance accounts are capped
 * at 50 requests/day *total*, shared across every free model, which isn't
 * enough for a live public demo. Verified live on 2026-09-14.
 *
 * BYOK (visitors bringing their own key) is unaffected — that path still
 * goes straight to OpenRouter from the browser, since it's about giving
 * visitors access to any model they want, not about our own free tier.
 *
 * Model ids below are verified against Groq's live `/v1/models` list (not
 * just docs, which were stale for at least one model) on 2026-09-14 —
 * `llama-3.3-70b-versatile` no longer exists on Groq despite being widely
 * documented; re-verify against the live list if these ever 404.
 */
export const FREE_DEFAULT_MODEL =
  process.env.GROQ_FREE_MODEL ?? "openai/gpt-oss-20b";

export const EVAL_CHAT_MODEL =
  process.env.EVAL_CHAT_MODEL ?? "openai/gpt-oss-20b";

/** Larger model for judging — reliable JSON/rubric scoring matters more than raw speed here. */
export const JUDGE_MODEL =
  process.env.JUDGE_MODEL ?? "openai/gpt-oss-120b";

export const GROQ_CHAT_COMPLETIONS_URL =
  "https://api.groq.com/openai/v1/chat/completions";
