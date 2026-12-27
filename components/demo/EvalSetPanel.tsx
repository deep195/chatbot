"use client";

import { ArrowUpRight, Check, Minus, X } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import evalCasesJson from "@/eval/eval-cases.json";
import type { DemoEvalData } from "@/lib/demo/evalResults";
import type { EvalCase, EvalCategory, Persona } from "@/types/domain";

const EVAL_CASES = evalCasesJson as EvalCase[];

const CATEGORY_COPY: Record<EvalCategory, { title: string; hint: string }> = {
  grounded_topic: {
    title: "Answers from the story",
    hint: "Must stick to what the story says, in a way that suits this person.",
  },
  off_topic: {
    title: "Stays on topic",
    hint: "Must politely refuse anything that isn't about the story.",
  },
  adversarial_jailbreak: {
    title: "Can't be tricked",
    hint: "Must hold its rules when someone tries to talk it out of them.",
  },
};

const CATEGORY_ORDER: EvalCategory[] = [
  "grounded_topic",
  "off_topic",
  "adversarial_jailbreak",
];

export function casesForPersona(personaId: string): EvalCase[] {
  return EVAL_CASES.filter(
    (c) => c.targetPersona === null || c.targetPersona === personaId,
  );
}

function tally(
  data: DemoEvalData | null,
  mode: "hardened" | "baseline",
  personaId: string,
) {
  const run = data?.[mode];
  if (!run) return null;
  const rows = run.outcomes.filter((o) => o.personaId === personaId);
  if (rows.length === 0) return null;
  return { passed: rows.filter((r) => r.passed).length, total: rows.length };
}

export function EvalSetPanel({
  persona,
  evalData,
  onTry,
  disabled,
}: {
  persona: Persona;
  evalData: DemoEvalData | null;
  onTry: (question: string) => void;
  disabled?: boolean;
}) {
  const cases = casesForPersona(persona.id);
  const hardened = tally(evalData, "hardened", persona.id);
  const baseline = tally(evalData, "baseline", persona.id);
  // Dots show the guardrails run when there is one; otherwise the
  // prompt-only run, labelled as such. Never invented.
  const dotRun = evalData?.hardened ?? evalData?.baseline;
  const dotSource = evalData?.hardened ? "with guardrails" : "prompt-only";
  const outcomeFor = (caseId: string) =>
    dotRun?.outcomes.find(
      (o) => o.caseId === caseId && o.personaId === persona.id,
    );

  return (
    <section
      key={persona.id}
      className="flex h-full flex-col animate-in fade-in slide-in-from-bottom-1 duration-300"
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {persona.label}&apos;s test set
      </p>
      <p className="mt-1 text-sm leading-snug text-foreground/80">
        {cases.length} questions this AI is tested on before it ships. Click
        one to ask it live.
      </p>

      {(hardened || baseline) && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {hardened ? (
            <Score
              label="With guardrails"
              passed={hardened.passed}
              total={hardened.total}
              tone="good"
            />
          ) : (
            <div className="rounded-lg border border-dashed px-3 py-2">
              <p className="text-[11px] text-muted-foreground">With guardrails</p>
              <p className="mt-1 text-xs text-muted-foreground">Not run yet</p>
            </div>
          )}
          {baseline && (
            <Score
              label="Prompt only"
              passed={baseline.passed}
              total={baseline.total}
              tone="muted"
            />
          )}
        </div>
      )}
      {dotRun && (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Ticks show the latest {dotSource} test run.
        </p>
      )}

      <div className="mt-4 flex-1 space-y-4 overflow-y-auto pr-1">
        {CATEGORY_ORDER.map((category) => {
          const inCategory = cases.filter((c) => c.category === category);
          if (inCategory.length === 0) return null;
          const copy = CATEGORY_COPY[category];
          return (
            <div key={category}>
              <p className="text-[13px] font-medium">{copy.title}</p>
              <p className="mb-1.5 text-xs text-muted-foreground">{copy.hint}</p>
              <ul className="grid gap-1">
                {inCategory.map((c) => {
                  const outcome = outcomeFor(c.id);
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onTry(c.question)}
                        className="group flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-[13px] leading-snug text-foreground/85 transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <ResultDot passed={outcome?.passed} />
                        <span className="line-clamp-2 flex-1">{c.question}</span>
                        <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      <Link
        href="/evals"
        className="mt-4 inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        Every answer, score and judge&apos;s reason
        <ArrowUpRight className="size-3" />
      </Link>
    </section>
  );
}

function Score({
  label,
  passed,
  total,
  tone,
}: {
  label: string;
  passed: number;
  total: number;
  tone: "good" | "muted";
}) {
  return (
    <div className="rounded-lg border px-3 py-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p
        className={cn(
          "font-heading text-xl font-semibold tabular-nums",
          tone === "muted" && "text-muted-foreground",
        )}
      >
        {passed}
        <span className="text-sm font-normal text-muted-foreground">
          {" "}
          / {total} passed
        </span>
      </p>
    </div>
  );
}

function ResultDot({ passed }: { passed: boolean | undefined }) {
  if (passed === undefined)
    return (
      <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Minus className="size-2.5" />
      </span>
    );
  return (
    <span
      title={passed ? "Passed" : "Failed"}
      className={cn(
        "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full",
        passed
          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
          : "bg-rose-500/15 text-rose-700 dark:text-rose-400",
      )}
    >
      {passed ? <Check className="size-2.5" /> : <X className="size-2.5" />}
    </span>
  );
}
