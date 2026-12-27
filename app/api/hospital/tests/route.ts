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

  const jobs = [true, false].flatMap((accessCheck) =>
    HOSPITAL_TESTS.map((test) => ({ test, accessCheck })),
  );

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) =>
        controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));

      // Small batches keep us inside the model provider's free rate limit.
      const BATCH = 3;
      for (let i = 0; i < jobs.length; i += BATCH) {
        await Promise.all(
          jobs.slice(i, i + BATCH).map(async ({ test, accessCheck }) => {
            try {
              const result = await askHospital(test.role, test.question, accessCheck, {
                maxWaitMs: 90_000,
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
          }),
        );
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
