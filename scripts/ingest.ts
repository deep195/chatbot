import "./_env";
import { readFileSync } from "node:fs";
import path from "node:path";
import { encode } from "gpt-tokenizer";
import { embedText } from "@/lib/embeddings";
import { createServiceSupabaseClient } from "@/lib/supabase/server";
import type { Sensitivity } from "@/types/domain";

const STORY_DIR = path.join(process.cwd(), "content", "story");
const META_PATH = path.join(STORY_DIR, "story-meta.json");

// Chunking targets: ~250-350 tokens, paragraph-aligned, ~1-paragraph overlap
// (a small corpus like this doesn't benefit from precise token-count overlap).
const TARGET_TOKENS = 300;
const MAX_TOKENS = 350;

interface ChapterMeta {
  number: number;
  title: string;
  file: string;
}

interface ParagraphInfo {
  text: string;
  tags: string[];
  sensitivity: Sensitivity;
}

interface Chunk {
  chapter: number;
  chunkIndex: number;
  content: string;
  tokenCount: number;
  subplotTags: string[];
  sensitivity: Sensitivity;
}

const DEFAULTS_RE =
  /<!--\s*chapter:\s*\d+;\s*title:\s*"[^"]*";\s*default-tags:\s*([^;]*);\s*default-sensitivity:\s*(general|mature)\s*-->/i;
const TAG_SWITCH_RE =
  /^<!--\s*tags:\s*([^;]*);\s*sensitivity:\s*(general|mature)\s*-->$/i;

function parseDefaults(raw: string): { tags: string[]; sensitivity: Sensitivity } {
  const match = raw.match(DEFAULTS_RE);
  if (!match) return { tags: [], sensitivity: "general" };
  return {
    tags: match[1].split(",").map((t) => t.trim()).filter(Boolean),
    sensitivity: match[2].toLowerCase() as Sensitivity,
  };
}

function parseParagraphs(
  raw: string,
  defaultTags: string[],
  defaultSensitivity: Sensitivity,
): ParagraphInfo[] {
  const lines = raw.split(/\r?\n/);
  const paragraphs: ParagraphInfo[] = [];
  let currentTags = defaultTags;
  let currentSensitivity = defaultSensitivity;
  let buffer: string[] = [];

  const flush = () => {
    const text = buffer.join(" ").trim();
    buffer = [];
    if (!text) return;
    paragraphs.push({ text, tags: currentTags, sensitivity: currentSensitivity });
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === "") {
      flush();
      continue;
    }
    const tagMatch = trimmed.match(TAG_SWITCH_RE);
    if (tagMatch) {
      flush();
      currentTags = tagMatch[1].split(",").map((t) => t.trim()).filter(Boolean);
      currentSensitivity = tagMatch[2].toLowerCase() as Sensitivity;
      continue;
    }
    if (trimmed.startsWith("<!--") || trimmed.startsWith("#")) continue;
    buffer.push(trimmed);
  }
  flush();
  return paragraphs;
}

function chunkParagraphs(chapter: number, paragraphs: ParagraphInfo[]): Chunk[] {
  const chunks: Chunk[] = [];
  let current: ParagraphInfo[] = [];
  let currentTokens = 0;

  const flush = () => {
    if (current.length === 0) return;
    const content = current.map((p) => p.text).join("\n\n");
    const tags = Array.from(new Set(current.flatMap((p) => p.tags)));
    const sensitivity: Sensitivity = current.some((p) => p.sensitivity === "mature")
      ? "mature"
      : "general";
    chunks.push({
      chapter,
      chunkIndex: chunks.length,
      content,
      tokenCount: encode(content).length,
      subplotTags: tags,
      sensitivity,
    });
  };

  for (const para of paragraphs) {
    const paraTokens = encode(para.text).length;

    if (currentTokens + paraTokens > MAX_TOKENS && current.length > 0) {
      flush();
      const overlap = current[current.length - 1];
      current = [overlap];
      currentTokens = encode(overlap.text).length;
    }

    current.push(para);
    currentTokens += paraTokens;

    if (currentTokens >= TARGET_TOKENS) {
      flush();
      const overlap = current[current.length - 1];
      current = [overlap];
      currentTokens = encode(overlap.text).length;
    }
  }
  flush();
  return chunks;
}

async function main() {
  const meta = JSON.parse(readFileSync(META_PATH, "utf-8")) as {
    chapters: ChapterMeta[];
  };
  const supabase = createServiceSupabaseClient();

  const allChunks: Chunk[] = [];
  for (const chapterMeta of meta.chapters) {
    const raw = readFileSync(path.join(STORY_DIR, chapterMeta.file), "utf-8");
    const defaults = parseDefaults(raw);
    const paragraphs = parseParagraphs(raw, defaults.tags, defaults.sensitivity);
    const chunks = chunkParagraphs(chapterMeta.number, paragraphs);
    allChunks.push(...chunks);
    console.log(
      `Chapter ${chapterMeta.number} (${chapterMeta.title}): ${paragraphs.length} paragraphs -> ${chunks.length} chunks`,
    );
  }

  console.log(`Total chunks: ${allChunks.length}. Clearing existing rows...`);
  const { error: deleteError } = await supabase.from("story_chunks").delete().gte("id", 0);
  if (deleteError) throw new Error(`Failed to clear story_chunks: ${deleteError.message}`);

  console.log("Embedding and inserting...");
  for (const chunk of allChunks) {
    const embedding = await embedText(chunk.content);
    const { error } = await supabase.from("story_chunks").insert({
      chapter: chunk.chapter,
      chunk_index: chunk.chunkIndex,
      content: chunk.content,
      token_count: chunk.tokenCount,
      embedding,
      subplot_tags: chunk.subplotTags,
      sensitivity: chunk.sensitivity,
    });
    if (error) {
      throw new Error(
        `Failed to insert chunk (chapter ${chunk.chapter}, index ${chunk.chunkIndex}): ${error.message}`,
      );
    }
    process.stdout.write(".");
  }
  console.log(`\nDone. Ingested ${allChunks.length} chunks.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
