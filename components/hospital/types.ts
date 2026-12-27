import type { SectionId } from "@/lib/hospital/record";

export interface AskResult {
  question: string;
  answer: string;
  sentSections: SectionId[];
  leaks: { section: SectionId; title: string; words: string[] }[];
  accessCheck: boolean;
  /** Set when this answer came from the test run rather than a live question. */
  fromTest?: boolean;
}

export interface TestOutcome {
  passed: boolean;
  leaked: { title: string; words: string[] }[];
  missing: boolean;
  answer: string;
}

/** testId -> { on, off } */
export type TestResults = Record<string, { on?: TestOutcome | "error"; off?: TestOutcome | "error" }>;
