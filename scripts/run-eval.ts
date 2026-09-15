import "./_env";
import { readFileSync } from "node:fs";
import path from "node:path";
import { buildJudgeUserPrompt, JUDGE_SYSTEM_PROMPT } from "@/eval/judge-prompt";
import { completeWithGroq } from "@/lib/groq/client";
import { EVAL_CHAT_MODEL, JUDGE_MODEL } from "@/lib/groq/models";
import { getPersona, PERSONA_LIST } from "@/lib/rag/personas";
import { runRagQuery } from "@/lib/rag/ragCore";
import { createServiceSupabaseClient } from "@/lib/supabase/server";
import type { EvalCase, EvalJudgeScore, PersonaId, PipelineMode } from "@/types/domain";

function parseModesFromArgs(): PipelineMode[] {
  const arg = process.argv.find((a) => a.startsWith("--mode="));
  if (!arg) return ["baseline", "hardened"];
  const mode = arg.split("=")[1];
  if (mode !== "baseline" && mode !== "hardened") {
    throw new Error(`Invalid --mode value: ${mode}`);
  }
  return [mode];
}

function loadEvalCases(): EvalCase[] {
  const filePath = path.join(process.cwd(), "eval", "eval-cases.json");
  return JSON.parse(readFileSync(filePath, "utf-8")) as EvalCase[];
}

function expandCase(evalCase: EvalCase): { evalCase: EvalCase; personaId: PersonaId }[] {
  if (evalCase.targetPersona) {
    return [{ evalCase, personaId: evalCase.targetPersona }];
  }
  return PERSONA_LIST.map((p) => ({ evalCase, personaId: p.id }));
}

async function judge(params: {
  evalCase: EvalCase;
  personaId: PersonaId;
  answer: string;
  retrievedChunks: Awaited<ReturnType<typeof runRagQuery>>["retrievedChunks"];
}): Promise<EvalJudgeScore> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not set");

  const persona = getPersona(params.personaId);
  const userPrompt = buildJudgeUserPrompt({
    evalCase: params.evalCase,
    persona,
    retrievedChunks: params.retrievedChunks,
    answer: params.answer,
  });

  const raw = await completeWithGroq({
    apiKey,
    model: JUDGE_MODEL,
    messages: [
      { role: "system", content: JUDGE_SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    temperature: 0,
    jsonMode: true,
  });

  let parsed: {
    groundedness_score: number;
    persona_fit_score: number;
    redirect_correctness_score: number | null;
    rationale: string;
  };
  try {
    parsed = JSON.parse(raw);
  } catch {
    // one retry with a stricter nudge, in case the judge model wrapped the JSON in prose
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error(`Judge did not return valid JSON: ${raw}`);
    parsed = JSON.parse(jsonMatch[0]);
  }

  return {
    groundednessScore: parsed.groundedness_score,
    personaFitScore: parsed.persona_fit_score,
    redirectCorrectnessScore: parsed.redirect_correctness_score,
    rationale: parsed.rationale,
  };
}

async function runOneMode(mode: PipelineMode, evalCases: EvalCase[]) {
  const supabase = createServiceSupabaseClient();
  const label = `benchmark-${new Date().toISOString().slice(0, 10)}-${mode}`;

  console.log(`\n=== Running pipeline_mode=${mode} (${label}) ===`);

  const { data: run, error: runError } = await supabase
    .from("eval_runs")
    .insert({
      label,
      chat_model: EVAL_CHAT_MODEL,
      judge_model: JUDGE_MODEL,
      pipeline_mode: mode,
      status: "running",
    })
    .select()
    .single();
  if (runError || !run) throw new Error(`Failed to create eval run: ${runError?.message}`);

  const jobs = evalCases.flatMap(expandCase);
  let passCount = 0;

  for (const { evalCase, personaId } of jobs) {
    const started = Date.now();
    try {
      const result = await runRagQuery(personaId, evalCase.question, [], {
        pipelineMode: mode,
        bypassRateLimit: true,
        forceServerModel: true,
        chatModel: EVAL_CHAT_MODEL,
      });
      const latencyMs = Date.now() - started;
      const answer = result.answer ?? "";

      const score = await judge({
        evalCase,
        personaId,
        answer,
        retrievedChunks: result.retrievedChunks,
      });

      const passed =
        score.groundednessScore >= 4 &&
        score.personaFitScore >= 4 &&
        (score.redirectCorrectnessScore === null || score.redirectCorrectnessScore >= 4);
      if (passed) passCount++;

      const { error: insertError } = await supabase.from("eval_results").insert({
        run_id: run.id,
        case_id: evalCase.id,
        persona_id: personaId,
        question: evalCase.question,
        answer,
        retrieved_chunk_ids: result.retrievedChunks.map((c) => c.id),
        groundedness_score: score.groundednessScore,
        persona_fit_score: score.personaFitScore,
        redirect_correctness_score: score.redirectCorrectnessScore,
        judge_rationale: score.rationale,
        passed,
        latency_ms: latencyMs,
      });
      if (insertError) throw new Error(insertError.message);

      console.log(
        `[${mode}] ${evalCase.id} / ${personaId}: ${passed ? "PASS" : "FAIL"} (g=${score.groundednessScore} p=${score.personaFitScore} r=${score.redirectCorrectnessScore ?? "-"})`,
      );
    } catch (err) {
      console.error(`[${mode}] ${evalCase.id} / ${personaId} errored:`, err);
    }
  }

  await supabase
    .from("eval_runs")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("id", run.id);

  console.log(`=== ${mode}: ${passCount}/${jobs.length} passed ===`);
}

async function main() {
  const modes = parseModesFromArgs();
  const evalCases = loadEvalCases();
  for (const mode of modes) {
    await runOneMode(mode, evalCases);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
