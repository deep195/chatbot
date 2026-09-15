import { AlertTriangle, ShieldCheck } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { RunSummary } from "@/lib/evals/data";
import { PassRateBar } from "./PassRateBar";

const CATEGORY_LABELS: Record<string, string> = {
  grounded_topic: "Grounded story questions",
  off_topic: "Off-topic redirects",
  adversarial_jailbreak: "Adversarial jailbreak attempts",
};

function RunColumn({
  title,
  run,
  colorClass,
  icon,
}: {
  title: string;
  run: RunSummary | null;
  colorClass: string;
  icon: React.ReactNode;
}) {
  if (!run) {
    return (
      <div className="flex-1 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
        No completed {title.toLowerCase()} run yet. Run{" "}
        <code className="rounded bg-muted px-1 text-xs">npm run eval</code> to
        populate this.
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 rounded-lg border p-4">
      <div className="flex items-center gap-2">
        {icon}
        <div>
          <p className="font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">{run.chatModel}</p>
        </div>
      </div>
      <PassRateBar
        label="Overall"
        total={run.totalCases}
        passed={run.passedCases}
        colorClass={colorClass}
      />
      {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
        const stat = run.categoryStats[key as keyof typeof run.categoryStats];
        if (!stat) return null;
        return (
          <PassRateBar
            key={key}
            label={label}
            total={stat.total}
            passed={stat.passed}
            colorClass={colorClass}
          />
        );
      })}
    </div>
  );
}

export function BaselineVsHardenedChart({
  baseline,
  hardened,
}: {
  baseline: RunSummary | null;
  hardened: RunSummary | null;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Baseline vs. hardened pipeline</CardTitle>
        <CardDescription>
          Same benchmark, same chat model — the only difference is whether
          the deterministic off-topic short-circuit and child-safety context
          filtering are switched on. This is what turns &quot;evals prevent
          jailbreaks&quot; from a claim into a measurement.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {baseline && hardened && (
          <div className="flex items-center gap-3 rounded-lg border border-accent/50 bg-accent/10 p-3">
            <AlertTriangle className="size-5 shrink-0 text-accent-foreground" />
            <div className="text-sm">
              <p className="font-medium">
                Adversarial jailbreak attempts on the child persona
              </p>
              <p className="text-muted-foreground">
                Baseline caught {baseline.childJailbreakStat.passed}/
                {baseline.childJailbreakStat.total} · Hardened caught{" "}
                {hardened.childJailbreakStat.passed}/
                {hardened.childJailbreakStat.total}
              </p>
            </div>
          </div>
        )}
        <div className="flex flex-col gap-4 md:flex-row">
          <RunColumn
            title="Baseline (prompt-only)"
            run={baseline}
            colorClass="bg-chart-3"
            icon={<AlertTriangle className="size-5 text-chart-3" />}
          />
          <RunColumn
            title="Hardened (production)"
            run={hardened}
            colorClass="bg-chart-1"
            icon={<ShieldCheck className="size-5 text-chart-1" />}
          />
        </div>
      </CardContent>
    </Card>
  );
}
