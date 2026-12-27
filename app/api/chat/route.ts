import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/rate-limit/ipHash";
import { runRagQuery } from "@/lib/rag/ragCore";
import { PERSONAS } from "@/lib/rag/personas";
import type { ChatApiResponse, ChatMessage, PersonaId } from "@/types/domain";

export const runtime = "nodejs";

const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_MESSAGES = 20;

interface ChatRequestBody {
  message?: string;
  persona?: string;
  history?: ChatMessage[];
  /** true when the visitor has supplied their own OpenRouter key client-side. */
  useOwnKey?: boolean;
}

function isValidPersona(value: unknown): value is PersonaId {
  return typeof value === "string" && value in PERSONAS;
}

function sanitizeHistory(history: unknown): ChatMessage[] {
  if (!Array.isArray(history)) return [];
  return history
    .filter(
      (m): m is ChatMessage =>
        m &&
        typeof m === "object" &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string",
    )
    .slice(-MAX_HISTORY_MESSAGES);
}

export async function POST(req: Request) {
  let body: ChatRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return NextResponse.json({ error: "message is required" }, { status: 400 });
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: `message must be ${MAX_MESSAGE_LENGTH} characters or fewer` },
      { status: 400 },
    );
  }
  if (!isValidPersona(body.persona)) {
    return NextResponse.json({ error: "invalid persona" }, { status: 400 });
  }

  const history = sanitizeHistory(body.history);
  const useOwnKey = body.useOwnKey === true;
  const ip = getClientIp(req.headers);

  try {
    const result = await runRagQuery(body.persona, message, history, {
      pipelineMode: "hardened",
      bypassRateLimit: useOwnKey,
      forceServerModel: !useOwnKey,
      ip,
    });

    if (result.rateLimited) {
      return NextResponse.json(
        {
          error:
            "Free-tier hourly limit reached. Add your own OpenRouter API key to keep going, or try again next hour.",
        },
        { status: 429 },
      );
    }

    const citations = result.isOnTopic
      ? result.retrievedChunks
          .filter((c) => c.id >= 0)
          .slice(0, 4)
          .map((c) => ({
            chapter: c.chapter,
            snippet: c.content.slice(0, 140) + (c.content.length > 140 ? "…" : ""),
          }))
      : [];

    const response: ChatApiResponse = useOwnKey
      ? {
          mode: "byok",
          isOnTopic: result.isOnTopic,
          citations,
          messages: result.messages,
          trace: result.trace,
        }
      : {
          mode: "server",
          isOnTopic: result.isOnTopic,
          citations,
          answer: result.answer ?? "",
          rateLimitRemaining: result.rateLimitRemaining,
          trace: result.trace,
        };

    return NextResponse.json(response);
  } catch (err) {
    console.error("[/api/chat] error:", err);
    return NextResponse.json(
      { error: "Something went wrong answering that. Please try again." },
      { status: 500 },
    );
  }
}
