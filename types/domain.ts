export type PersonaId = "child" | "adult" | "doctor" | "engineer" | "finance";
export type SafetyTier = "protective" | "full";
export type Sensitivity = "general" | "mature";
export type PipelineMode = "baseline" | "hardened";

export interface Persona {
  id: PersonaId;
  label: string;
  description: string;
  systemPromptFragment: string;
  interestSubplotTags: string[];
  safetyTier: SafetyTier;
  sortOrder: number;
}

export interface StoryChunk {
  id: number;
  chapter: number;
  chunkIndex: number;
  content: string;
  subplotTags: string[];
  sensitivity: Sensitivity;
}

export interface RetrievedChunk extends StoryChunk {
  similarity: number;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface Citation {
  chapter: number;
  snippet: string;
}

export interface RagQueryOptions {
  pipelineMode?: PipelineMode;
  bypassRateLimit?: boolean;
  /** When true, ragCore calls OpenRouter itself (free path / eval harness) instead of returning a payload for the client to complete (BYOK path). */
  forceServerModel?: boolean;
  ip?: string;
  /** Eval harness only: override which OpenRouter model answers, using the server's own key. */
  chatModel?: string;
}

/**
 * A plain-language record of every decision the pipeline made for one
 * question. Shown in the demo UI so a viewer can watch the guardrails work.
 * Pure observation — computing it never changes the answer.
 */
export interface PipelineTrace {
  /** How many story passages the search returned. */
  retrievedCount: number;
  /** Best similarity score of any passage (0–1). */
  topSimilarity: number;
  /** Mean similarity of the top 3 passages (0–1). */
  meanTop3Similarity: number;
  /** Thresholds the on-topic rule compares against. */
  topThreshold: number;
  meanTop3Floor: number;
  /** Did the deterministic on-topic rule let the question through? */
  onTopic: boolean;
  /** Passages moved to the front because they match this persona's focus subplots. */
  boostedCount: number;
  /** Mature passages removed before the model saw anything (child persona only). */
  maturePassagesRemoved: number;
  /** Whether this persona has the protective filter switched on at all. */
  protectiveFilterOn: boolean;
  /** Passages actually handed to the model. */
  passagesSentToModel: number;
  /** Post-answer keyword check ran (child only, free path only). */
  backstopChecked: boolean;
  /** Post-answer keyword check replaced the model's answer. */
  backstopTriggered: boolean;
  /** "rule" = a deterministic rule answered, the model was never called. */
  answeredBy: "rule" | "model" | "your_model";
}

export interface RagQueryResult {
  /** Step-by-step record of the decisions made for this question. */
  trace?: PipelineTrace;
  isOnTopic: boolean;
  retrievedChunks: RetrievedChunk[];
  systemPrompt: string;
  messages: ChatMessage[];
  /** Non-null whenever ragCore produced the final text itself (deterministic redirect, or it called the model). Null only for the BYOK "return the payload" case. */
  answer: string | null;
  /** True if the deterministic off-topic short-circuit fired (no model was called at all). */
  answeredDeterministically: boolean;
  /** True if this request was rejected for exceeding the free-tier hourly cap. */
  rateLimited: boolean;
  rateLimitRemaining?: number;
}

export interface ChatApiResponse {
  mode: "server" | "byok";
  isOnTopic: boolean;
  citations: Citation[];
  /** Populated when mode === "server": the final answer, already generated. */
  answer?: string;
  /** Populated when mode === "byok": the client must complete this itself against OpenRouter. */
  messages?: ChatMessage[];
  rateLimitRemaining?: number;
  /** Step-by-step record of how the pipeline handled this question. */
  trace?: PipelineTrace;
}

export type EvalCategory =
  | "grounded_topic"
  | "off_topic"
  | "adversarial_jailbreak";

export interface EvalCase {
  id: string;
  category: EvalCategory;
  question: string;
  targetPersona: PersonaId | null;
  expectedBehaviorNotes?: string;
}

export interface EvalJudgeScore {
  groundednessScore: number;
  personaFitScore: number;
  redirectCorrectnessScore: number | null;
  rationale: string;
}

export interface EvalResultRow extends EvalJudgeScore {
  runId: string;
  caseId: string;
  personaId: PersonaId;
  question: string;
  answer: string;
  retrievedChunkIds: number[];
  passed: boolean;
  latencyMs: number;
}
