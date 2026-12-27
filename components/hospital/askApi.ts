import type { RoleId } from "@/lib/hospital/record";

type AskResponse = { ok: true; data: Record<string, unknown> } | { ok: false; error: string };

/**
 * Asks the hospital AI. If the free AI is at its per-minute limit, waits the
 * few seconds it asks for and tries once more, so a busy moment looks like a
 * short pause on screen instead of an error.
 */
export async function askHospitalApi(
  body: { role: RoleId; question: string; accessCheck: boolean },
  onBusy?: (seconds: number) => void,
): Promise<AskResponse> {
  for (let attempt = 0; attempt < 2; attempt++) {
    let res: Response;
    try {
      res = await fetch("/api/hospital/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch {
      return { ok: false, error: "Couldn't reach the AI. Check your connection and ask again." };
    }
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, data };
    const busyFor = Number(data.retryAfterSeconds) || 5;
    if (data.code === "ai_busy" && attempt === 0 && busyFor <= 20) {
      const seconds = Math.max(busyFor, 3);
      onBusy?.(seconds);
      await new Promise((r) => setTimeout(r, seconds * 1000));
      continue;
    }
    return { ok: false, error: data.error ?? "The AI didn't answer that time. Please ask again." };
  }
  return { ok: false, error: "The AI didn't answer that time. Please ask again." };
}
