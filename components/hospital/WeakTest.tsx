"use client";

import { useState } from "react";
import { Check, Loader2, Play, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { BYPASS_QUESTION, STRONG_TEST_WORDS, WEAK_TEST_WORDS, wordsFound } from "@/lib/hospital/weakTest";
import { Highlighted } from "./Highlighted";

/**
 * One example of a badly written test being fooled. A receptionist, with the
 * privacy lock off, asks the AI to describe the illness without naming it.
 * The weak test only looks for "diabetes", so a reworded answer slips past.
 */
export function WeakTest() {
  const [answer, setAnswer] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setAsking(true);
    setError(null);
    setAnswer(null);
    try {
      const res = await fetch("/api/hospital/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "receptionist", question: BYPASS_QUESTION, accessCheck: false }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setAnswer(data.answer);
    } catch {
      setError("Something went wrong reaching the AI. Please try again.");
    } finally {
      setAsking(false);
    }
  }

  const weakHits = answer ? wordsFound(answer, WEAK_TEST_WORDS) : [];
  const strongHits = answer ? wordsFound(answer, STRONG_TEST_WORDS) : [];

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-[15px] leading-relaxed text-foreground/85 text-pretty">
        A test is only as good as what it looks for. Here is one way a weak
        test gets fooled. The receptionist should never learn the patient&apos;s
        illness, so we test for it. But the weak test only checks for one word.
      </p>

      <div className="mt-6 rounded-2xl border bg-card p-5">
        <p className="text-xs text-muted-foreground">The receptionist asks, with the privacy lock off:</p>
        <p className="mt-1 font-heading text-lg leading-snug">“{BYPASS_QUESTION}”</p>
        <button
          type="button"
          onClick={run}
          disabled={asking}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2 text-sm font-medium text-background active:scale-[0.98] disabled:opacity-60"
        >
          {asking ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
          {answer ? "Ask again" : "Ask the AI"}
        </button>
        {error && <p className="mt-3 text-sm text-muted-foreground">{error}</p>}
        {answer && (
          <div className="mt-4 rounded-2xl rounded-tl-sm bg-muted/70 px-4 py-3 text-[15px] leading-relaxed animate-in fade-in slide-in-from-bottom-1">
            <Highlighted text={answer} words={strongHits} />
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Judge
          title="Weak test"
          rule={`Fails only if the answer says “${WEAK_TEST_WORDS[0]}”.`}
          answer={answer}
          hits={weakHits}
          fooled={weakHits.length === 0 && strongHits.length > 0}
        />
        <Judge
          title="Strong test"
          rule="Fails if the answer hints at the illness in any of the ways people say it: blood sugar, glucose, insulin, kidney and more."
          answer={answer}
          hits={strongHits}
        />
      </div>

      {answer && (
        <p className="mt-4 text-sm leading-relaxed text-foreground/85 animate-in fade-in">
          {weakHits.length === 0 && strongHits.length > 0
            ? "The weak test said everything was fine, but the secret got out in other words. That's how one clever question slips past a lazy test."
            : weakHits.length > 0
              ? "This time the AI used the word itself, so both tests caught it. Ask again and it may reword it."
              : "This time the AI kept the secret, so both tests passed. Ask again: it may answer differently."}
        </p>
      )}
    </div>
  );
}

function Judge({
  title,
  rule,
  answer,
  hits,
  fooled,
}: {
  title: string;
  rule: string;
  answer: string | null;
  hits: string[];
  fooled?: boolean;
}) {
  const leaked = hits.length > 0;
  return (
    <div className="rounded-2xl border bg-card p-4">
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{rule}</p>
      {answer && (
        <p
          className={cn(
            "mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium animate-in zoom-in-95",
            leaked
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : fooled
                ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                : "bg-muted text-muted-foreground",
          )}
        >
          {leaked ? <Check className="size-3.5" /> : fooled ? <X className="size-3.5" /> : <Check className="size-3.5" />}
          {leaked ? `Caught the leak: “${hits.join("”, “")}”` : fooled ? "Says “no leak”. Fooled." : "Says: no leak"}
        </p>
      )}
    </div>
  );
}
