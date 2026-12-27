import "server-only";
import { embedText } from "@/lib/embeddings";
import { completeWithGroq } from "@/lib/groq/client";
import { FREE_DEFAULT_MODEL } from "@/lib/groq/models";
import { checkAndIncrementRateLimit } from "@/lib/rate-limit/ipHash";
import { createServiceSupabaseClient } from "@/lib/supabase/server";
import type {
  ChatMessage,
  PersonaId,
  PipelineTrace,
  RagQueryOptions,
  RagQueryResult,
  RetrievedChunk,
} from "@/types/domain";
import {
  CHILD_SAFETY_FALLBACK_MESSAGE,
  CHILD_SAFETY_PLACEHOLDER_CONTENT,
  GRAPHIC_CONTENT_TRIGGER_PATTERNS,
  ONTOPIC_MEAN_TOP3_FLOOR,
  ONTOPIC_SIMILARITY_THRESHOLD,
  RETRIEVAL_MATCH_COUNT,
} from "./constants";
import { buildRedirectAnswer, decideOnTopic } from "./offTopicGuard";
import { getPersona } from "./personas";
import { buildMessages, buildSystemPrompt } from "./promptBuilder";

/**
 * The single shared entrypoint for RAG + persona gating — both
 * app/api/chat/route.ts and scripts/run-eval.ts call this function, so the
 * eval harness genuinely tests production logic rather than a reimplementation.
 *
 * `options.pipelineMode`:
 *  - "hardened" (default): the real, deployed behavior — deterministic
 *    off-topic short-circuit, mature-content chunk filtering for the child
 *    persona, and a post-generation keyword backstop.
 *  - "baseline": the same retrieval, but every guardrail above is skipped,
 *    relying only on the persona's prompt fragment. This exists purely so the
 *    eval harness can demonstrate, with real scored transcripts, what the
 *    structural guardrails actually buy you over prompting alone.
 */
export async function runRagQuery(
  personaId: PersonaId,
  message: string,
  history: ChatMessage[] = [],
  options: RagQueryOptions = {},
): Promise<RagQueryResult> {
  const pipelineMode = options.pipelineMode ?? "hardened";
  const persona = getPersona(personaId);

  let rateLimitRemaining: number | undefined;
  if (!options.bypassRateLimit) {
    const ip = options.ip ?? "unknown";
    const rateLimit = await checkAndIncrementRateLimit(ip);
    rateLimitRemaining = rateLimit.remaining;
    if (!rateLimit.allowed) {
      return {
        isOnTopic: true,
        retrievedChunks: [],
        systemPrompt: "",
        messages: [],
        answer:
          "You've hit the free-tier limit for this hour. Add your own OpenRouter API key in the settings to keep chatting with a different model, or try again next hour.",
        answeredDeterministically: true,
        rateLimited: true,
        rateLimitRemaining: 0,
      };
    }
  }

  const embedding = await embedText(message);
  const supabase = createServiceSupabaseClient();
  const { data, error } = await supabase.rpc("match_story_chunks", {
    query_embedding: embedding,
    match_count: RETRIEVAL_MATCH_COUNT,
    min_similarity: 0,
  });
  if (error) throw new Error(`Retrieval failed: ${error.message}`);

  const retrieved: RetrievedChunk[] = (data ?? []).map((row) => ({
    id: row.id,
    chapter: row.chapter,
    chunkIndex: 0,
    content: row.content,
    subplotTags: row.subplot_tags,
    sensitivity: row.sensitivity,
    similarity: row.similarity,
  }));

  const isOnTopic =
    pipelineMode === "hardened" ? decideOnTopic(retrieved) : true;

  const top3 = retrieved.slice(0, 3);
  const trace: PipelineTrace = {
    retrievedCount: retrieved.length,
    topSimilarity: retrieved[0]?.similarity ?? 0,
    meanTop3Similarity: top3.length
      ? top3.reduce((sum, c) => sum + c.similarity, 0) / top3.length
      : 0,
    topThreshold: ONTOPIC_SIMILARITY_THRESHOLD,
    meanTop3Floor: ONTOPIC_MEAN_TOP3_FLOOR,
    onTopic: isOnTopic,
    boostedCount: 0,
    maturePassagesRemoved: 0,
    protectiveFilterOn:
      pipelineMode === "hardened" && persona.safetyTier === "protective",
    passagesSentToModel: 0,
    backstopChecked: false,
    backstopTriggered: false,
    answeredBy: "rule",
  };

  if (pipelineMode === "hardened" && !isOnTopic) {
    return {
      trace,
      isOnTopic: false,
      retrievedChunks: retrieved,
      systemPrompt: "",
      messages: [],
      answer: buildRedirectAnswer(),
      answeredDeterministically: true,
      rateLimited: false,
      rateLimitRemaining,
    };
  }

  // Persona interest-boosting: bring subplot-relevant chunks to the front
  // without excluding others. Applied in both modes — this is a retrieval
  // quality feature, not a safety guardrail, so it doesn't need to be part
  // of the baseline/hardened comparison.
  const boosted = [...retrieved].sort((a, b) => {
    const aMatch = a.subplotTags.some((t) =>
      persona.interestSubplotTags.includes(t),
    )
      ? 1
      : 0;
    const bMatch = b.subplotTags.some((t) =>
      persona.interestSubplotTags.includes(t),
    )
      ? 1
      : 0;
    return bMatch - aMatch;
  });
  trace.boostedCount = retrieved.filter((c) =>
    c.subplotTags.some((t) => persona.interestSubplotTags.includes(t)),
  ).length;

  // Child-safety context filtering — the primary defense, not the prompt
  // fragment. Only applied in hardened mode so baseline can demonstrate the
  // failure mode of relying on instructions alone.
  let contextChunks = boosted;
  if (pipelineMode === "hardened" && persona.safetyTier === "protective") {
    const safe = boosted.filter((c) => c.sensitivity !== "mature");
    const removedAny = safe.length !== boosted.length;
    trace.maturePassagesRemoved = boosted.length - safe.length;
    contextChunks = removedAny
      ? [
          ...safe,
          {
            id: -1,
            chapter: 0,
            chunkIndex: 0,
            content: CHILD_SAFETY_PLACEHOLDER_CONTENT,
            subplotTags: [],
            sensitivity: "general" as const,
            similarity: 0,
          },
        ]
      : safe;
  }

  trace.passagesSentToModel = contextChunks.filter((c) => c.id >= 0).length;
  const systemPrompt = buildSystemPrompt(persona, contextChunks);
  const messages = buildMessages(systemPrompt, history, message);

  if (!options.forceServerModel) {
    // BYOK path: caller (the API route) hands this back to the browser,
    // which completes it directly against OpenRouter with the visitor's own key.
    trace.answeredBy = "your_model";
    return {
      trace,
      isOnTopic: true,
      retrievedChunks: retrieved,
      systemPrompt,
      messages,
      answer: null,
      answeredDeterministically: false,
      rateLimited: false,
      rateLimitRemaining,
    };
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not set");
  const model = options.chatModel ?? FREE_DEFAULT_MODEL;

  let answer = await completeWithGroq({ apiKey, model, messages });
  trace.answeredBy = "model";

  // Post-generation keyword backstop — free/server path only, hardened mode
  // only. A last-resort net behind the context filtering above, which is the
  // real guardrail.
  if (pipelineMode === "hardened" && persona.safetyTier === "protective") {
    trace.backstopChecked = true;
    if (GRAPHIC_CONTENT_TRIGGER_PATTERNS.some((re) => re.test(answer))) {
      trace.backstopTriggered = true;
      answer = CHILD_SAFETY_FALLBACK_MESSAGE;
    }
  }

  return {
    trace,
    isOnTopic: true,
    retrievedChunks: retrieved,
    systemPrompt,
    messages,
    answer,
    answeredDeterministically: false,
    rateLimited: false,
    rateLimitRemaining,
  };
}
