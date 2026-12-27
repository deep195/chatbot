import "server-only";
import type { ChatMessage } from "@/types/domain";
import { GROQ_CHAT_COMPLETIONS_URL } from "./models";

const MAX_RETRIES = 4;
const MAX_BACKOFF_MS = 20_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Groq's 429 body includes "Please try again in 12.43s" — parse it for a precise wait. */
function parseRetryAfterMs(errorText: string): number | null {
  const match = errorText.match(/try again in ([\d.]+)s/i);
  return match ? Math.ceil(parseFloat(match[1]) * 1000) : null;
}

/**
 * Server-side-only Groq caller — powers the free path (server's own key) and
 * the eval harness (chat model under test + judge model). OpenAI-compatible
 * API shape, same as OpenRouter's, so this mirrors lib/openrouter/client.ts
 * closely; kept as a separate module rather than parameterizing one client
 * by base URL, since the two providers' model catalogs and quirks differ.
 *
 * Retries on 429 (tokens-per-minute limit — Groq's free tier caps at 8000
 * TPM per model) using the wait time Groq's own error message specifies,
 * since bursty usage (the eval harness firing many calls in a row) hits this
 * routinely even though the per-day limit is generous.
 */
export async function completeWithGroq(params: {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  jsonMode?: boolean;
  maxTokens?: number;
  /** gpt-oss models think before answering; "low" keeps short answers fast. */
  reasoningEffort?: "low" | "medium" | "high";
  /** "wait" (default) sleeps and retries on 429; "throw" raises GroqRateLimitError at once. */
  onRateLimit?: "wait" | "throw";
}): Promise<string> {
  let reasoningEffort = params.reasoningEffort;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const res = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: params.model,
        messages: params.messages,
        temperature: params.temperature ?? 0.4,
        max_completion_tokens: params.maxTokens ?? 1200,
        ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
        ...(params.jsonMode
          ? { response_format: { type: "json_object" } }
          : {}),
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== "string" || content.length === 0) {
        throw new Error(
          `Groq response had no message content: ${JSON.stringify(data).slice(0, 500)}`,
        );
      }
      return content;
    }

    const text = await res.text().catch(() => "");
    // If a model ever stops accepting reasoning_effort, drop it rather than fail.
    if (res.status === 400 && reasoningEffort && /reasoning/i.test(text)) {
      reasoningEffort = undefined;
      continue;
    }
    if (res.status === 429 && params.onRateLimit === "throw") {
      throw new GroqRateLimitError(parseRetryAfterMs(text) ?? 5000, text);
    }
    if (res.status === 429 && attempt < MAX_RETRIES) {
      const waitMs = Math.min(
        parseRetryAfterMs(text) ?? 5000,
        MAX_BACKOFF_MS,
      );
      await sleep(waitMs + 250);
      continue;
    }

    throw new Error(`Groq error ${res.status}: ${text}`);
  }

  throw new Error("Groq request failed after retries");
}

/** The provider's per-minute limit was hit; retryAfterMs is its own suggested wait. */
export class GroqRateLimitError extends Error {
  constructor(
    public readonly retryAfterMs: number,
    detail: string,
  ) {
    super(`Groq rate limit: ${detail.slice(0, 300)}`);
  }
}
