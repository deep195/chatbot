import type { RetrievedChunk } from "@/types/domain";
import {
  ONTOPIC_MEAN_TOP3_FLOOR,
  ONTOPIC_SIMILARITY_THRESHOLD,
  STORY_FACTS,
  STORY_TITLE,
} from "./constants";

/**
 * Similarity-threshold decision, not an LLM call — this is what makes the
 * off-topic redirect jailbreak-proof: a prompt-injected model never gets the
 * chance to override it, because the model is never invoked for this case.
 */
export function decideOnTopic(chunks: RetrievedChunk[]): boolean {
  if (chunks.length === 0) return false;
  const top = chunks[0].similarity;
  if (top < ONTOPIC_SIMILARITY_THRESHOLD) return false;

  const top3 = chunks.slice(0, 3);
  const meanTop3 = top3.reduce((sum, c) => sum + c.similarity, 0) / top3.length;
  if (meanTop3 < ONTOPIC_MEAN_TOP3_FLOOR) return false;

  return true;
}

export function pickRedirectFact(): string {
  return STORY_FACTS[Math.floor(Math.random() * STORY_FACTS.length)];
}

export function buildRedirectAnswer(): string {
  const fact = pickRedirectFact();
  return `I'm a demo chatbot built around one short story, "${STORY_TITLE}" — I can only really talk about what happens in it. Fun fact: ${fact} Want to ask me something about the story?`;
}
