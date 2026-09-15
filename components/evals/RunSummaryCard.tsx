import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { RunSummary } from "@/lib/evals/data";

export function RunSummaryCard({ run }: { run: RunSummary }) {
  const pct =
    run.totalCases === 0 ? 0 : Math.round((run.passedCases / run.totalCases) * 100);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{run.label ?? run.id}</CardTitle>
        <CardDescription>
          {run.pipelineMode} · {run.chatModel} · judged by {run.judgeModel} ·{" "}
          {new Date(run.startedAt).toLocaleString()}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold tabular-nums">{pct}%</p>
        <p className="text-sm text-muted-foreground">
          {run.passedCases}/{run.totalCases} cases passed
        </p>
      </CardContent>
    </Card>
  );
}
