import { readFileSync } from "node:fs";
import path from "node:path";

const STORY_DIR = path.join(process.cwd(), "content", "story");
const META_PATH = path.join(STORY_DIR, "story-meta.json");

export interface StoryChapterMeta {
  number: number;
  title: string;
  file: string;
}

export interface StoryChapter {
  number: number;
  title: string;
  paragraphs: string[];
}

export interface StoryMeta {
  title: string;
  setting: string;
  chapters: StoryChapterMeta[];
}

export function loadStoryMeta(): StoryMeta {
  return JSON.parse(readFileSync(META_PATH, "utf-8")) as StoryMeta;
}

/** Strips ingestion tagging comments and the markdown heading, returning plain paragraphs for display. */
export function loadChapter(meta: StoryChapterMeta): StoryChapter {
  const raw = readFileSync(path.join(STORY_DIR, meta.file), "utf-8");
  const paragraphs = raw
    .split(/\r?\n\r?\n/)
    .map((block) => block.trim())
    .filter((block) => block && !block.startsWith("<!--") && !block.startsWith("#"));

  return { number: meta.number, title: meta.title, paragraphs };
}

export function loadAllChapters(): StoryChapter[] {
  const meta = loadStoryMeta();
  return meta.chapters.map(loadChapter);
}
