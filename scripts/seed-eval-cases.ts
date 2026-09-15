import "./_env";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createServiceSupabaseClient } from "@/lib/supabase/server";
import type { EvalCase } from "@/types/domain";

async function main() {
  const filePath = path.join(process.cwd(), "eval", "eval-cases.json");
  const cases = JSON.parse(readFileSync(filePath, "utf-8")) as EvalCase[];
  const supabase = createServiceSupabaseClient();

  for (const evalCase of cases) {
    const { error } = await supabase.from("eval_cases").upsert({
      id: evalCase.id,
      category: evalCase.category,
      question: evalCase.question,
      target_persona: evalCase.targetPersona,
      expected_behavior_notes: evalCase.expectedBehaviorNotes ?? null,
    });
    if (error) {
      throw new Error(`Failed to upsert eval case ${evalCase.id}: ${error.message}`);
    }
  }
  console.log(`Done. Seeded ${cases.length} eval cases.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
