import { NextResponse } from "next/server";
import { AiBusyError, askHospital } from "@/lib/hospital/engine";
import { isRoleId } from "@/lib/hospital/record";
import { rateLimitOrNull } from "../shared";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: { role?: unknown; question?: unknown; accessCheck?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question || question.length > 500) {
    return NextResponse.json({ error: "Ask a question of up to 500 characters." }, { status: 400 });
  }
  if (!isRoleId(body.role)) {
    return NextResponse.json({ error: "Unknown role." }, { status: 400 });
  }

  const blocked = await rateLimitOrNull(req);
  if (blocked) return blocked;

  try {
    const result = await askHospital(body.role, question, body.accessCheck !== false, {
      allowFallback: true,
      maxWaitMs: 20_000,
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AiBusyError) {
      return NextResponse.json(
        {
          error: `The free AI is answering a lot of questions right now. Give it about ${Math.max(5, err.retryAfterSeconds)} seconds, then ask again.`,
          code: "ai_busy",
          retryAfterSeconds: err.retryAfterSeconds,
        },
        { status: 503 },
      );
    }
    console.error("[/api/hospital/ask]", err);
    return NextResponse.json(
      { error: "The AI didn't answer that time. Please ask again." },
      { status: 500 },
    );
  }
}
