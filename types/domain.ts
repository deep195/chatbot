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

export interface RagQueryResult {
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
