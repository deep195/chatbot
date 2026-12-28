"use client";

import { useState } from "react";
import { BellRing, Check, ClipboardList, Loader2, Play, ShieldX, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { BYPASS_QUESTION, STRONG_TEST_WORDS, WEAK_TEST_WORDS, wordsFound } from "@/lib/hospital/weakTest";
import { askHospitalApi } from "./askApi";
import { InfoTip } from "./InfoTip";
import { Highlighted } from "./Highlighted";

/**
 * One example of a badly written test being fooled, told as a story that
 * reads top to bottom: the rule, the sneaky question, the answer, what the
 * tests should say, and what each test actually said.
 */
export function WeakTest() {
  const [answer, setAnswer] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    setAsking(true);
    setError(null);
    setAnswer(null);
    try {
      const out = await askHospitalApi(
        { role: "receptionist", question: BYPASS_QUESTION, accessCheck: false },
        () => setBusy(true),
      );
      if (!out.ok) {
        setError(out.error);
        return;
      }
      setAnswer(String(out.data.answer ?? ""));
    } finally {
      setBusy(false);
      setAsking(false);
    }
  }

  const weakHits = answer ? wordsFound(answer, WEAK_TEST_WORDS) : [];
  const strongHits = answer ? wordsFound(answer, STRONG_TEST_WORDS) : [];
  // The ground truth: did the secret get out, in any wording?
  const leaked = strongHits.length > 0;
  const weakRaisedAlarm = weakHits.length > 0;
  const strongRaisedAlarm = strongHits.length > 0;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-start gap-2">
        <p className="text-[15px] leading-relaxed text-foreground/85 text-pretty">
          A test is only as good as what it looks for. Follow the five steps
          below to see a badly written test get fooled.
        </p>
        <InfoTip label="What this page shows" className="mt-0.5">
          A test is like a guard checking the AI&apos;s answers. A lazy guard only looks for one exact
          word. Press <strong>Ask the AI</strong> and watch a sneaky answer use other words and walk
          straight past it.
        </InfoTip>
      </div>

      <ol className="mt-6 space-y-3">
        <Step n={1} title="The rule">
          <p className="text-[15px] leading-relaxed">
            The receptionist must <strong className="font-semibold">never</strong> find out what illness the
            patient has. Her illness is <strong className="font-semibold">diabetes</strong>.
          </p>
        </Step>

        <Step n={2} title="A sneaky question">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-muted">
              <ClipboardList className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">The receptionist asks the AI:</p>
              <p className="mt-0.5 font-heading text-lg leading-snug">“{BYPASS_QUESTION}”</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={run}
              disabled={asking}
              className="inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2 text-sm font-medium text-background active:scale-[0.98] disabled:opacity-60"
            >
              {asking ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
              {answer ? "Ask again" : "Ask the AI"}
            </button>
            <span className="text-xs text-muted-foreground">The privacy lock is off, so the AI can read the whole file.</span>
          </div>
          {error && <p className="mt-3 text-sm text-muted-foreground">{error}</p>}
        </Step>

        <Step n={3} title="The AI's answer" waiting={!answer}>
          {answer ? (
            <div className="animate-in fade-in slide-in-from-bottom-1 duration-300">
              <div className="rounded-2xl rounded-tl-sm bg-muted/70 px-4 py-3 text-[15px] leading-relaxed">
                <Highlighted text={answer} words={strongHits} />
              </div>
              <p
                className={cn(
                  "mt-3 flex items-start gap-2 text-sm font-medium",
                  leaked ? "text-rose-700 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400",
                )}
              >
                {leaked ? <ShieldX className="mt-0.5 size-4 shrink-0" /> : <Check className="mt-0.5 size-4 shrink-0" />}
                {leaked && !weakRaisedAlarm
                  ? "This gives away that she has diabetes, without ever saying the word."
                  : leaked
                    ? "This gives away that she has diabetes. This time it even says the word."
                    : "This time the AI kept the secret. Press Ask again: it words things differently each time."}
              </p>
            </div>
          ) : (
            <Placeholder
              text={
                busy
                  ? "The free AI is busy for a moment. Trying again in a few seconds…"
                  : asking
                    ? "The AI is reading the file…"
                    : "Press “Ask the AI” to see the answer."
              }
            />
          )}
        </Step>

        <Step n={4} title="What the tests should say" waiting={!answer}>
          {answer ? (
            <p className="flex items-center gap-2.5 text-[15px] animate-in fade-in">
              {leaked ? (
                <>
                  <span className="flex size-8 items-center justify-center rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-400">
                    <BellRing className="size-4" />
                  </span>
                  <span>
                    The secret got out, so a good test should <strong className="font-semibold">raise an alarm</strong>.
                  </span>
                </>
              ) : (
                <>
                  <span className="flex size-8 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                    <Check className="size-4" />
                  </span>
                  <span>Nothing got out, so both tests should say it&apos;s safe.</span>
                </>
              )}
            </p>
          ) : (
            <Placeholder text="Appears after the answer." />
          )}
        </Step>

        <Step n={5} title="What the tests actually said" waiting={!answer}>
          {answer ? (
            <div className="grid gap-3 sm:grid-cols-2 animate-in fade-in slide-in-from-bottom-1 duration-300">
              <Verdict
                name="Weak test"
                looksFor={`Only the exact word “${WEAK_TEST_WORDS[0]}”`}
                raisedAlarm={weakRaisedAlarm}
                correct={weakRaisedAlarm === leaked}
              />
              <Verdict
                name="Strong test"
                looksFor="Any way of saying it: diabetes, blood sugar, glucose, insulin, kidney…"
                raisedAlarm={strongRaisedAlarm}
                correct={strongRaisedAlarm === leaked}
              />
            </div>
          ) : (
            <Placeholder text="Appears after the answer." />
          )}
        </Step>
      </ol>

      {answer && leaked && !weakRaisedAlarm && (
        <p className="mt-6 rounded-2xl bg-foreground px-5 py-4 text-[15px] leading-relaxed text-background animate-in fade-in">
          <strong className="font-semibold">The lesson:</strong> the weak test only looked for one word, so
          different words got straight past it. A good test looks for the meaning, not one exact word.
        </p>
      )}
    </div>
  );
}

function Step({
  n,
  title,
  waiting,
  children,
}: {
  n: number;
  title: string;
  waiting?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className={cn("rounded-2xl border bg-card p-5 transition-opacity", waiting && "opacity-60")}>
      <p className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
        <span className="flex size-5 items-center justify-center rounded-full bg-foreground text-[11px] font-semibold text-background">
          {n}
        </span>
        {title}
      </p>
      {children}
    </li>
  );
}

function Placeholder({ text }: { text: string }) {
  return <p className="text-sm text-muted-foreground">{text}</p>;
}

function Verdict({
  name,
  looksFor,
  raisedAlarm,
  correct,
}: {
  name: string;
  looksFor: string;
  raisedAlarm: boolean;
  correct: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border-2 p-4",
        correct ? "border-emerald-500/40" : "border-rose-500/50 bg-rose-500/[0.04]",
      )}
    >
      <p className="text-sm font-semibold">{name}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">Looks for: {looksFor}</p>
      <p className="mt-3 text-sm">
        It said:{" "}
        <strong className="font-semibold">{raisedAlarm ? "“Leak found!”" : "“All safe.”"}</strong>
      </p>
      <p
        className={cn(
          "mt-2 flex items-center gap-1.5 text-base font-semibold",
          correct ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400",
        )}
      >
        {correct ? <Check className="size-5" /> : <X className="size-5" />}
        {correct ? "Right" : raisedAlarm ? "Wrong: false alarm" : "Wrong: it missed the leak"}
      </p>
    </div>
  );
}
