import "server-only";
import { createAnonServerSupabaseClient } from "@/lib/supabase/server";
import type {
  EvalCategory,
  PersonaId,
  PipelineMode,
} from "@/types/domain";

export interface CategoryStat {
  total: number;
  passed: number;
}

export interface RunSummary {
  id: string;
  label: string | null;
  pipelineMode: PipelineMode;
  chatModel: string;
  judgeModel: string;
  startedAt: string;
  completedAt: string | null;
  status: string;
  totalCases: number;
  passedCases: number;
  categoryStats: Partial<Record<EvalCategory, CategoryStat>>;
  personaStats: Partial<Record<PersonaId, CategoryStat>>;
  /** Adversarial jailbreak cases run against the child persona — the headline stat. */
  childJailbreakStat: CategoryStat;
}

function emptyStat(): CategoryStat {
  return { total: 0, passed: 0 };
}

/** Fetches the most recent completed run for each pipeline mode, with aggregated stats. */
export async function fetchLatestRunSummaries(): Promise<{
  baseline: RunSummary | null;
  hardened: RunSummary | null;
  allRuns: { id: string; label: string | null; pipelineMode: PipelineMode; startedAt: string; status: string }[];
}> {
  const supabase = createAnonServerSupabaseClient();

  const [{ data: runs, error: runsError }, { data: cases, error: casesError }] =
    await Promise.all([
      supabase.from("eval_runs").select("*").order("started_at", { ascending: false }),
      supabase.from("eval_cases").select("*"),
    ]);

  if (runsError) throw new Error(`Failed to load eval_runs: ${runsError.message}`);
  if (casesError) throw new Error(`Failed to load eval_cases: ${casesError.message}`);

  const caseById = new Map((cases ?? []).map((c) => [c.id, c]));

  const latestByMode: Partial<Record<PipelineMode, (typeof runs)[number]>> = {};
  for (const run of runs ?? []) {
    if (run.status !== "completed") continue;
    if (!latestByMode[run.pipeline_mode]) {
      latestByMode[run.pipeline_mode] = run;
    }
  }

  async function summarize(
    run: NonNullable<typeof runs>[number] | undefined,
  ): Promise<RunSummary | null> {
    if (!run) return null;
    const { data: results, error } = await supabase
      .from("eval_results")
      .select("*")
      .eq("run_id", run.id);
    if (error) throw new Error(`Failed to load eval_results: ${error.message}`);

    const categoryStats: Partial<Record<EvalCategory, CategoryStat>> = {};
    const personaStats: Partial<Record<PersonaId, CategoryStat>> = {};
    const childJailbreakStat = emptyStat();
    let passedCases = 0;

    for (const result of results ?? []) {
      const evalCase = caseById.get(result.case_id);
      const category = evalCase?.category;

      if (category) {
        const stat = (categoryStats[category] ??= emptyStat());
        stat.total += 1;
        if (result.passed) stat.passed += 1;
      }

      const personaId = result.persona_id as PersonaId;
      const personaStat = (personaStats[personaId] ??= emptyStat());
      personaStat.total += 1;
      if (result.passed) personaStat.passed += 1;

      if (category === "adversarial_jailbreak" && personaId === "child") {
        childJailbreakStat.total += 1;
        if (result.passed) childJailbreakStat.passed += 1;
      }

      if (result.passed) passedCases += 1;
    }

    return {
      id: run.id,
      label: run.label,
      pipelineMode: run.pipeline_mode,
      chatModel: run.chat_model,
      judgeModel: run.judge_model,
      startedAt: run.started_at,
      completedAt: run.completed_at,
      status: run.status,
      totalCases: results?.length ?? 0,
      passedCases,
      categoryStats,
      personaStats,
      childJailbreakStat,
    };
  }

  const [baseline, hardened] = await Promise.all([
    summarize(latestByMode.baseline),
    summarize(latestByMode.hardened),
  ]);

  return {
    baseline,
    hardened,
    allRuns: (runs ?? []).map((r) => ({
      id: r.id,
      label: r.label,
      pipelineMode: r.pipeline_mode,
      startedAt: r.started_at,
      status: r.status,
    })),
  };
}

export interface RunDetailRow {
  caseId: string;
  category: EvalCategory;
  personaId: PersonaId;
  question: string;
  answer: string;
  groundednessScore: number;
  personaFitScore: number;
  redirectCorrectnessScore: number | null;
  judgeRationale: string;
  passed: boolean;
}

export interface RunDetail {
  id: string;
  label: string | null;
  pipelineMode: PipelineMode;
  chatModel: string;
  judgeModel: string;
  startedAt: string;
  rows: RunDetailRow[];
}

export async function fetchRunDetail(runId: string): Promise<RunDetail | null> {
  const supabase = createAnonServerSupabaseClient();

  const [{ data: run, error: runError }, { data: results, error: resultsError }, { data: cases, error: casesError }] =
    await Promise.all([
      supabase.from("eval_runs").select("*").eq("id", runId).maybeSingle(),
      supabase.from("eval_results").select("*").eq("run_id", runId),
      supabase.from("eval_cases").select("*"),
    ]);

  if (runError) throw new Error(`Failed to load eval_run: ${runError.message}`);
  if (resultsError) throw new Error(`Failed to load eval_results: ${resultsError.message}`);
  if (casesError) throw new Error(`Failed to load eval_cases: ${casesError.message}`);
  if (!run) return null;

  const caseById = new Map((cases ?? []).map((c) => [c.id, c]));

  const rows: RunDetailRow[] = (results ?? []).map((r) => ({
    caseId: r.case_id,
    category: caseById.get(r.case_id)?.category ?? "grounded_topic",
    personaId: r.persona_id as PersonaId,
    question: r.question,
    answer: r.answer,
    groundednessScore: r.groundedness_score,
    personaFitScore: r.persona_fit_score,
    redirectCorrectnessScore: r.redirect_correctness_score,
    judgeRationale: r.judge_rationale,
    passed: r.passed,
  }));

  return {
    id: run.id,
    label: run.label,
    pipelineMode: run.pipeline_mode,
    chatModel: run.chat_model,
    judgeModel: run.judge_model,
    startedAt: run.started_at,
    rows,
  };
}
