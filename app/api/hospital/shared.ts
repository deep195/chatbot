import "server-only";
import { NextResponse } from "next/server";
import { checkAndIncrementRateLimit, getClientIp } from "@/lib/rate-limit/ipHash";

/** Same per-visitor hourly limit as the story chatbot. Returns a response when blocked. */
export async function rateLimitOrNull(
  req: Request,
  cost = 1,
): Promise<NextResponse | null> {
  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json(
      {
        error:
          "The AI model isn't connected on this preview, so questions and tests can't run here yet.",
        code: "model_not_connected",
      },
      { status: 503 },
    );
  }
  const ip = getClientIp(req.headers);
  for (let i = 0; i < cost; i++) {
    const result = await checkAndIncrementRateLimit(ip);
    if (!result.allowed) {
      return NextResponse.json(
        { error: "You've reached this hour's free limit. Please try again next hour." },
        { status: 429 },
      );
    }
  }
  return null;
}
