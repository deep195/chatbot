import "server-only";
import { createAnonServerSupabaseClient } from "@/lib/supabase/server";
import type { PersonaId, PipelineMode } from "@/types/domain";

export interface CaseOutcome {
  caseId: string;
  personaId: PersonaId;
  passed: boolean;
}

export interface LatestRunOutcomes {
  runLabel: string | null;
  startedAt: string;
  outcomes: CaseOutcome[];
}

export type DemoEvalData = Partial<Record<PipelineMode, LatestRunOutcomes>>;

/**
 * Real pass/fail results from the most recent completed run of each pipeline
 * mode. Returns null when the database can't be reached, so the demo shows
 * the test questions without any numbers rather than made-up ones.
 */
export async function fetchDemoEvalData(): Promise<DemoEvalData | null> {
  try {
    const supabase = createAnonServerSupabaseClient();
    const { data: runs, error } = await supabase
      .from("eval_runs")
      .select("*")
      .eq("status", "completed")
      .order("started_at", { ascending: false });
    if (error) throw error;

    const result: DemoEvalData = {};
    for (const mode of ["hardened", "baseline"] as const) {
      const run = (runs ?? []).find((r) => r.pipeline_mode === mode);
      if (!run) continue;
      const { data: rows, error: rowsError } = await supabase
        .from("eval_results")
        .select("case_id, persona_id, passed")
        .eq("run_id", run.id);
      if (rowsError) throw rowsError;
      result[mode] = {
        runLabel: run.label,
        startedAt: run.started_at,
        outcomes: (rows ?? []).map((r) => ({
          caseId: r.case_id,
          personaId: r.persona_id as PersonaId,
          passed: r.passed,
        })),
      };
    }
    return result;
  } catch (err) {
    console.error("[demo] eval results unavailable:", err);
    return null;
  }
}
