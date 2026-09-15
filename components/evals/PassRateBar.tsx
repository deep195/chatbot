import { cn } from "@/lib/utils";

export function PassRateBar({
  label,
  total,
  passed,
  colorClass,
}: {
  label: string;
  total: number;
  passed: number;
  colorClass?: string;
}) {
  const pct = total === 0 ? 0 : Math.round((passed / total) * 100);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">
          {passed}/{total} ({pct}%)
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full", colorClass ?? "bg-primary")}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
