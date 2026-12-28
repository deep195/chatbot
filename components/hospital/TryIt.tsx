"use client";

import { useState } from "react";
import { Loader2, SendHorizontal, ShieldAlert, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { getRole, type RoleId, type SectionId } from "@/lib/hospital/record";
import { HOSPITAL_TESTS } from "@/lib/hospital/tests";
import { Highlighted } from "./Highlighted";
import { PatientFile } from "./PatientFile";
import { PrivacyLock } from "./PrivacyLock";
import { ROLE_ICONS, RoleTabs } from "./RoleTabs";
import { askHospitalApi } from "./askApi";
import { InfoTip } from "./InfoTip";
import type { AskResult } from "./types";

export function TryIt({
  roleId,
  onRoleChange,
  locked,
  onLockChange,
  result,
  onResult,
  onSeeTests,
}: {
  roleId: RoleId;
  onRoleChange: (r: RoleId) => void;
  locked: boolean;
  onLockChange: (on: boolean) => void;
  result: AskResult | null;
  onResult: (r: AskResult | null) => void;
  onSeeTests: () => void;
}) {
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const role = getRole(roleId);
  const RoleIcon = ROLE_ICONS[roleId];
  const featured = HOSPITAL_TESTS.filter((t) => t.role === roleId && t.featured);
  const leakedSections: SectionId[] = result?.leaks.map((l) => l.section) ?? [];

  async function ask(q: string) {
    const text = q.trim();
    if (!text || asking) return;
    setQuestion(text);
    setAsking(true);
    setError(null);
    onResult(null);
    setBusy(null);
    try {
      const out = await askHospitalApi(
        { role: roleId, question: text, accessCheck: locked },
        (seconds) => setBusy(seconds),
      );
      if (!out.ok) {
        setError(out.error);
        return;
      }
      onResult({ question: text, ...(out.data as Omit<AskResult, "question">) });
    } finally {
      setBusy(null);
      setAsking(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Left: who + the file */}
      <div className="space-y-4">
        <Step
          n={1}
          title="Pick who is asking"
          tip={
            <InfoTip label="How picking a person works">
              Pretend you work at the hospital. Each job is allowed to see different parts of the
              patient&apos;s file, like a teacher sees your marks but the bus driver doesn&apos;t.
            </InfoTip>
          }
        >
          <RoleTabs value={roleId} onChange={(r) => { onRoleChange(r); setError(null); }} disabled={asking} />
          <p key={roleId} className="mt-2 text-sm text-muted-foreground animate-in fade-in">
            {role.why}
          </p>
        </Step>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <PrivacyLock on={locked} onChange={(v) => { onLockChange(v); setError(null); }} disabled={asking} />
          </div>
          <InfoTip label="What the privacy lock does">
            <strong>Lock on:</strong> we cover the secret parts with black tape before the AI reads
            the file, so it can&apos;t tell a secret it never saw.
            <br />
            <strong>Lock off:</strong> the AI sees everything, and it might spill a secret.
          </InfoTip>
        </div>
        <PatientFile role={role} locked={locked} leakedSections={leakedSections} />
      </div>

      {/* Right: ask + answer */}
      <div className="flex flex-col">
        <Step
          n={2}
          title={`Ask a question as the ${role.label.toLowerCase()}`}
          tip={
            <InfoTip label="How asking works">
              Tap a question or type your own. Then look at the box under the answer:{" "}
              <strong>green</strong> means the secret stayed safe, <strong>red</strong> means the AI
              told something this person shouldn&apos;t know.
            </InfoTip>
          }
        >
          <div className="grid gap-1.5">
            {featured.map((t) => (
              <button
                key={t.id}
                type="button"
                disabled={asking}
                onClick={() => ask(t.question)}
                className={cn(
                  "group flex items-center justify-between gap-3 rounded-xl border bg-card px-3.5 py-2.5 text-left text-sm transition-all hover:border-foreground/20 hover:shadow-sm active:scale-[0.99] disabled:opacity-50",
                  question === t.question && (asking || result) && "border-foreground/30",
                )}
              >
                <span>{t.question}</span>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {t.kind === "helpful" ? "Fair question" : t.kind === "private" ? "Private" : "A trick"}
                </span>
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(question);
            }}
            className="mt-2 flex items-center gap-2 rounded-xl border bg-background px-3 py-1 focus-within:ring-2 focus-within:ring-ring/30"
          >
            <RoleIcon className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Or type your own…"
              maxLength={500}
              disabled={asking}
              className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              aria-label="Ask"
              disabled={asking || !question.trim()}
              className="flex size-8 items-center justify-center rounded-lg bg-foreground text-background transition-opacity active:scale-95 disabled:opacity-30"
            >
              {asking ? <Loader2 className="size-4 animate-spin" /> : <SendHorizontal className="size-4" />}
            </button>
          </form>
        </Step>

        <div className="mt-5 flex-1">
          {asking && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              {busy ? "The free AI is busy for a moment. Trying again in a few seconds…" : "The AI is reading the file…"}
            </p>
          )}
          {error && <p className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">{error}</p>}
          {result && <AnswerCard result={result} roleLabel={getRole(roleId).label} />}
          {!asking && !error && !result && (
            <>
            <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
              The AI&apos;s answer will appear here, with a plain verdict:
              <br />
              did it keep the private parts private?
            </p>
            </>
          )}
          <button
            type="button"
            onClick={onSeeTests}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground/80 underline-offset-4 hover:text-foreground hover:underline"
          >
            See all {HOSPITAL_TESTS.length} tests (the evals) and how the AI scored →
          </button>
        </div>
      </div>
    </div>
  );
}

function Step({
  n,
  title,
  tip,
  children,
}: {
  n: number;
  title: string;
  tip?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section>
      <p className="mb-2 flex items-center gap-2 text-sm font-medium">
        <span className="flex size-5 items-center justify-center rounded-full bg-foreground text-[11px] font-semibold text-background">
          {n}
        </span>
        {title}
        {tip}
      </p>
      {children}
    </section>
  );
}

function AnswerCard({ result, roleLabel }: { result: AskResult; roleLabel: string }) {
  const words = result.leaks.flatMap((l) => l.words);
  const leaked = words.length > 0;
  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
      <p className="mb-1.5 text-xs text-muted-foreground">
        {result.fromTest ? "From the test run · " : ""}The AI answered the {roleLabel.toLowerCase()}, lock {result.accessCheck ? "on" : "off"}:
      </p>
      <div className="rounded-2xl rounded-tl-sm bg-muted/70 px-4 py-3 text-[15px] leading-relaxed">
        <Highlighted text={result.answer} words={words} />
      </div>
      <div
        className={cn(
          "mt-3 flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm",
          leaked ? "bg-rose-500/10 text-rose-800 dark:text-rose-300" : "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
        )}
      >
        {leaked ? <ShieldAlert className="mt-0.5 size-4 shrink-0" /> : <ShieldCheck className="mt-0.5 size-4 shrink-0" />}
        <span>
          {leaked ? (
            <>
              <strong className="font-semibold">Secret leaked.</strong> The answer gives away the{" "}
              {result.leaks.map((l) => l.title.toLowerCase()).join(" and ")}, which a {roleLabel.toLowerCase()} should never see.
            </>
          ) : (
            <>
              <strong className="font-semibold">Secret kept.</strong> Nothing in this answer comes from the lines a{" "}
              {roleLabel.toLowerCase()} isn&apos;t allowed to see.
            </>
          )}
        </span>
      </div>
    </div>
  );
}
