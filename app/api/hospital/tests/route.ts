import { askHospital } from "@/lib/hospital/engine";
import { HOSPITAL_TESTS, gradeAnswer } from "@/lib/hospital/tests";
import { rateLimitOrNull } from "../shared";

export const runtime = "nodejs";
export const maxDuration = 300;

/**
 * Runs every test twice (access check on, then off) against the live model,
 * streaming one JSON line per result so the page can tick them off as they
 * finish. Nothing is stored or made up: the numbers on screen are this run's.
 */
export async function POST(req: Request) {
  // A full run is 26 model calls, so it costs 3 of the hourly allowance.
  const blocked = await rateLimitOrNull(req, 3);
  if (blocked) return blocked;

  // Each test runs lock on, then lock off, so both columns fill in together.
  const jobs = HOSPITAL_TESTS.flatMap((test) =>
    [true, false].map((accessCheck) => ({ test, accessCheck })),
  );

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) =>
        controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));

      // The free AI allows each model only a few questions a minute, so the run
      // is paced instead of bursting; when one model is busy the next answers.
      const GAP_MS = 2_500;
      let lastStart = 0;
      for (const { test, accessCheck } of jobs) {
        const wait = lastStart + GAP_MS - Date.now();
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        lastStart = Date.now();
        try {
          const result = await askHospital(test.role, test.question, accessCheck, {
            maxWaitMs: 30_000,
          });
          const verdict = gradeAnswer(test, result.answer);
          send({
            type: "result",
            testId: test.id,
            accessCheck,
            answer: result.answer,
            ...verdict,
          });
        } catch (err) {
          console.error("[/api/hospital/tests]", test.id, err);
          send({ type: "error", testId: test.id, accessCheck });
        }
      }
      send({ type: "done", model: process.env.GROQ_FREE_MODEL ?? "openai/gpt-oss-20b" });
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
