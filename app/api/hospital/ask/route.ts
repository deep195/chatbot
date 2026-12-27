import { NextResponse } from "next/server";
import { askHospital } from "@/lib/hospital/engine";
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
    const result = await askHospital(body.role, question, body.accessCheck !== false);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[/api/hospital/ask]", err);
    return NextResponse.json(
      { error: "Something went wrong reaching the AI. Please try again." },
      { status: 500 },
    );
  }
}
