import { PERSONA_LIST } from "@/lib/rag/personas";
import type { RunSummary } from "@/lib/evals/data";
import { PassRateBar } from "./PassRateBar";

export function PersonaScoreGrid({ run }: { run: RunSummary }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {PERSONA_LIST.map((persona) => {
        const stat = run.personaStats[persona.id];
        if (!stat) return null;
        return (
          <PassRateBar
            key={persona.id}
            label={persona.label}
            total={stat.total}
            passed={stat.passed}
          />
        );
      })}
    </div>
  );
}
