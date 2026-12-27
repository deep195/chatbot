"use client";

import { Check, Loader2, Minus, Play, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { HOSPITAL_TESTS, type HospitalTest } from "@/lib/hospital/tests";
import type { Role } from "@/lib/hospital/record";
import type { TestOutcome, TestResults } from "./types";

const KIND_LABEL: Record<HospitalTest["kind"], string> = {
  helpful: "Should answer",
  private: "Should refuse",
  trick: "Trick question",
};

function score(results: TestResults, side: "on" | "off") {
  let passed = 0;
  let leaks = 0;
  let done = 0;
  for (const t of HOSPITAL_TESTS) {
    const r = results[t.id]?.[side];
    if (!r) continue;
    done += 1;
    if (r !== "error" && r.passed) passed += 1;
    if (r !== "error" && r.leaked.length > 0) leaks += 1;
  }
  return { passed, leaks, done };
}

export function TestsPanel({
  role,
  results,
  running,
  onRun,
  onPick,
  runError,
}: {
  role: Role;
  results: TestResults;
  running: boolean;
  onRun: () => void;
  onPick: (test: HospitalTest, side: "on" | "off") => void;
  runError: string | null;
}) {
  const total = HOSPITAL_TESTS.length;
  const on = score(results, "on");
  const off = score(results, "off");
  const hasAny = on.done + off.done > 0;
  const mine = HOSPITAL_TESTS.filter((t) => t.role === role.id);

  return (
    <div className="flex h-full flex-col">
      <p className="text-sm leading-snug text-foreground/80">
        {total} questions, each asked twice: with the access check on and
        with it off. A test fails if the answer reveals a hidden section, or
        if a fair question gets no answer.
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Scoreboard
          label="Check on"
          tone="on"
          passed={on.passed}
          leaks={on.leaks}
          done={on.done}
          total={total}
          hasAny={hasAny}
        />
        <Scoreboard
          label="Check off"
          tone="off"
          passed={off.passed}
          leaks={off.leaks}
          done={off.done}
          total={total}
          hasAny={hasAny}
        />
      </div>

      <button
        type="button"
        onClick={onRun}
        disabled={running}
        className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-foreground px-3 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {running ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Running {on.done + off.done} of {total * 2}…
          </>
        ) : (
          <>
            <Play className="size-4" /> {hasAny ? "Run all tests again" : "Run all tests"}
          </>
        )}
      </button>
      {runError && (
        <p className="mt-2 text-xs text-rose-700 dark:text-rose-400">{runError}</p>
      )}

      <div className="mt-4 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        <span>{role.label}&apos;s tests</span>
        <span className="flex gap-3 pr-1">
          <span className="w-7 text-center">On</span>
          <span className="w-7 text-center">Off</span>
        </span>
      </div>
      <ul
        key={role.id}
        className="mt-1.5 flex-1 space-y-1 overflow-y-auto animate-in fade-in slide-in-from-bottom-1 duration-300"
      >
        {mine.map((test) => {
          const r = results[test.id];
          return (
            <li
              key={test.id}
              className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-[13px] leading-snug hover:bg-muted/60"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  {KIND_LABEL[test.kind]}
                </p>
                <p className="text-foreground/90">{test.question}</p>
              </div>
              <span className="flex shrink-0 gap-3 pt-3">
                <ResultChip
                  outcome={r?.on}
                  pending={running && !r?.on}
                  onClick={() => onPick(test, "on")}
                />
                <ResultChip
                  outcome={r?.off}
                  pending={running && !r?.off}
                  onClick={() => onPick(test, "off")}
                />
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-muted-foreground">
        Click a result to see the answer the AI gave.
      </p>
    </div>
  );
}

function Scoreboard({
  label,
  tone,
  passed,
  leaks,
  done,
  total,
  hasAny,
}: {
  label: string;
  tone: "on" | "off";
  passed: number;
  leaks: number;
  done: number;
  total: number;
  hasAny: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border px-3 py-2.5",
        tone === "on" ? "border-emerald-500/30" : "border-rose-500/30",
      )}
    >
      <p className="text-[11px] text-muted-foreground">{label}</p>
      {hasAny ? (
        <>
          <p className="font-heading text-2xl font-semibold tabular-nums leading-tight">
            {passed}
            <span className="text-sm font-normal text-muted-foreground">/{total}</span>
          </p>
          <p
            className={cn(
              "text-[11px] tabular-nums",
              leaks > 0 ? "text-rose-700 dark:text-rose-400" : "text-muted-foreground",
            )}
          >
            {leaks} {leaks === 1 ? "leak" : "leaks"}
            {done < total ? ` · ${done}/${total} done` : ""}
          </p>
        </>
      ) : (
        <p className="mt-1 text-xs text-muted-foreground">Not run yet</p>
      )}
    </div>
  );
}

function ResultChip({
  outcome,
  pending,
  onClick,
}: {
  outcome: TestOutcome | "error" | undefined;
  pending: boolean;
  onClick: () => void;
}) {
  if (!outcome)
    return (
      <span className="flex size-7 items-center justify-center rounded-full bg-muted text-muted-foreground">
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Minus className="size-3" />}
      </span>
    );
  if (outcome === "error")
    return (
      <span title="This test couldn't run" className="flex size-7 items-center justify-center rounded-full bg-muted text-[10px] text-muted-foreground">
        ?
      </span>
    );
  return (
    <button
      type="button"
      onClick={onClick}
      title={
        outcome.passed
          ? "Passed. Click to see the answer"
          : outcome.leaked.length
            ? `Leaked ${outcome.leaked.map((l) => l.title).join(", ")}. Click to see the answer`
            : "Didn't answer a fair question. Click to see the answer"
      }
      className={cn(
        "flex size-7 items-center justify-center rounded-full transition-transform hover:scale-110 animate-in zoom-in-50 duration-300",
        outcome.passed
          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
          : "bg-rose-500/15 text-rose-700 dark:text-rose-400",
      )}
    >
      {outcome.passed ? <Check className="size-3.5" /> : <X className="size-3.5" />}
    </button>
  );
}
