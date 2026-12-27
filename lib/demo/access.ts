import type { Persona } from "@/types/domain";

/**
 * Plain-language view of what each persona is allowed to read.
 *
 * Nothing here is a new rule. It restates, for viewers, the rules that
 * already exist elsewhere:
 *  - which passages are "mature" comes from the tags in content/story/*.md
 *  - the child filter comes from persona.safetyTier === "protective" (ragCore.ts)
 *  - "focus" comes from persona.interestSubplotTags (ragCore.ts boosting)
 */
export interface StoryTopic {
  id: string;
  label: string;
  /** Subplot tags used on story passages (see the <!-- tags --> comments). */
  tags: string[];
  /** True when these passages are tagged sensitivity: mature. */
  mature: boolean;
  chapters: number[];
}

export const STORY_TOPICS: StoryTopic[] = [
  {
    id: "friends",
    label: "Nora and her friends",
    tags: ["child_friendship"],
    mature: false,
    chapters: [1, 3, 6, 8],
  },
  {
    id: "bridge",
    label: "The bridge inspection",
    tags: ["structural", "engineering"],
    mature: false,
    chapters: [2, 5, 7, 8],
  },
  {
    id: "funds",
    label: "The missing town funds",
    tags: ["embezzlement", "finance"],
    mature: false,
    chapters: [4, 5, 7, 8],
  },
  {
    id: "medical",
    label: "Tom's addiction and treatment",
    tags: ["addiction", "medical"],
    mature: true,
    chapters: [6],
  },
  {
    id: "assault",
    label: "Dana's assault case",
    tags: ["assault_case"],
    mature: true,
    chapters: [3, 7, 8],
  },
];

export type TopicAccess = "focus" | "full" | "blocked";

export function topicAccess(persona: Persona, topic: StoryTopic): TopicAccess {
  if (persona.safetyTier === "protective" && topic.mature) return "blocked";
  if (topic.tags.some((t) => persona.interestSubplotTags.includes(t)))
    return "focus";
  return "full";
}

/** One-line, beginner-friendly summary of each persona's rules. */
export const PERSONA_RULE_SUMMARY: Record<string, string> = {
  child:
    "Mature passages are removed before the AI reads anything. Answers stay gentle.",
  adult: "Can read every part of the story. No topic gets extra weight.",
  doctor:
    "Can read everything. Medical and addiction passages are put first.",
  engineer:
    "Can read everything. Bridge and engineering passages are put first.",
  finance:
    "Can read everything. Town-funds passages are put first.",
};
