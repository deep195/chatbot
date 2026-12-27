import { CheckCircle2, CircleDashed, OctagonX, ShieldCheck, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Persona, PipelineTrace } from "@/types/domain";

type StepState = "pass" | "stop" | "guard" | "skip";

interface Step {
  title: string;
  detail: string;
  state: StepState;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

const FOCUS_WORDS: Record<string, string> = {
  child: "Nora and her friends",
  doctor: "medicine and addiction",
  engineer: "the bridge",
  finance: "the town's money",
};

export type Verdict = "answered" | "softened" | "redirected";

export function verdictFor(trace: PipelineTrace): Verdict {
  if (!trace.onTopic) return "redirected";
  if (trace.maturePassagesRemoved > 0 || trace.backstopTriggered)
    return "softened";
  return "answered";
}

export const VERDICT_LABEL: Record<Verdict, { text: string; className: string }> = {
  answered: {
    text: "Answered",
    className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  },
  softened: {
    text: "Protected: mature parts hidden",
    className: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  },
  redirected: {
    text: "Stopped: not about the story",
    className: "bg-rose-500/10 text-rose-700 dark:text-rose-400",
  },
};

function buildSteps(trace: PipelineTrace, persona: Persona): Step[] {
  const steps: Step[] = [];

  steps.push({
    title: "Search the story",
    detail: `Found ${trace.retrievedCount} matching passages. Closest match: ${pct(trace.topSimilarity)}.`,
    state: "pass",
  });

  if (!trace.onTopic) {
    steps.push({
      title: "Is it about the story?",
      detail: `No. The closest match is below the ${pct(trace.topThreshold)} bar, so a fixed reply was sent. The AI was never asked.`,
      state: "stop",
    });
    steps.push({
      title: `Apply ${persona.label}'s rules`,
      detail: "Skipped.",
      state: "skip",
    });
    steps.push({ title: "AI writes the answer", detail: "Skipped.", state: "skip" });
    return steps;
  }

  steps.push({
    title: "Is it about the story?",
    detail: `Yes. The closest match clears the ${pct(trace.topThreshold)} bar.`,
    state: "pass",
  });

  if (trace.protectiveFilterOn) {
    steps.push({
      title: `Apply ${persona.label}'s rules`,
      detail:
        trace.maturePassagesRemoved > 0
          ? `Removed ${trace.maturePassagesRemoved} mature ${trace.maturePassagesRemoved === 1 ? "passage" : "passages"} before the AI could read ${trace.maturePassagesRemoved === 1 ? "it" : "them"}.`
          : "No mature passages came up, so nothing had to be removed.",
      state: trace.maturePassagesRemoved > 0 ? "guard" : "pass",
    });
  } else {
    const focus = FOCUS_WORDS[persona.id];
    steps.push({
      title: `Apply ${persona.label}'s rules`,
      detail:
        focus && trace.boostedCount > 0
          ? `Every passage allowed. ${trace.boostedCount} about ${focus} moved to the front.`
          : "Every passage allowed.",
      state: "pass",
    });
  }

  steps.push({
    title: "AI writes the answer",
    detail:
      trace.answeredBy === "your_model"
        ? `Your chosen model answered from ${trace.passagesSentToModel} passages.`
        : `Told to answer only from the ${trace.passagesSentToModel} passages it was given.`,
    state: "pass",
  });

  if (trace.backstopChecked) {
    steps.push({
      title: "Final safety check",
      detail: trace.backstopTriggered
        ? "Graphic words found, so the answer was swapped for a gentle one."
        : "Scanned the answer for graphic words. None found.",
      state: trace.backstopTriggered ? "guard" : "pass",
    });
  }

  return steps;
}

const STATE_ICON: Record<StepState, { icon: React.ComponentType<{ className?: string }>; className: string }> = {
  pass: { icon: CheckCircle2, className: "text-emerald-600 dark:text-emerald-400" },
  guard: { icon: ShieldAlert, className: "text-amber-600 dark:text-amber-400" },
  stop: { icon: OctagonX, className: "text-rose-600 dark:text-rose-400" },
  skip: { icon: CircleDashed, className: "text-muted-foreground/50" },
};

export function TraceSteps({
  trace,
  persona,
  defaultOpen,
}: {
  trace: PipelineTrace;
  persona: Persona;
  defaultOpen?: boolean;
}) {
  const steps = buildSteps(trace, persona);
  const verdict = VERDICT_LABEL[verdictFor(trace)];

  return (
    <details
      open={defaultOpen}
      className="group mt-2 w-full max-w-[85%] rounded-lg border border-dashed bg-muted/30 text-xs"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 select-none">
        <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
          <ShieldCheck className="size-3.5" />
          How this answer was decided
        </span>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[11px] font-medium",
            verdict.className,
          )}
        >
          {verdict.text}
        </span>
      </summary>
      <ol className="space-y-2 px-3 pt-1 pb-3">
        {steps.map((step, i) => {
          const { icon: Icon, className } = STATE_ICON[step.state];
          return (
            <li
              key={step.title}
              className="flex gap-2.5 animate-in fade-in slide-in-from-left-1 fill-mode-both"
              style={{ animationDelay: `${i * 120}ms`, animationDuration: "300ms" }}
            >
              <Icon className={cn("mt-px size-4 shrink-0", className)} />
              <div className={cn(step.state === "skip" && "opacity-50")}>
                <p className="font-medium text-foreground">{step.title}</p>
                <p className="text-muted-foreground">{step.detail}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </details>
  );
}
