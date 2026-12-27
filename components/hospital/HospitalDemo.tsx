"use client";

import { useEffect, useState } from "react";
import { CircleCheck, CircleX, Loader2, SendHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { getRole, RECORD, type RoleId, type SectionId } from "@/lib/hospital/record";
import { HOSPITAL_TESTS, type HospitalTest } from "@/lib/hospital/tests";
import { AccessSwitch } from "./AccessSwitch";
import { PatientFile } from "./PatientFile";
import { ROLE_ICONS, RolePicker } from "./RolePicker";
import { TestsPanel } from "./TestsPanel";
import type { AskResult, TestResults } from "./types";

const RESULTS_STORAGE = "hospital:testResults:v1";

export function HospitalDemo() {
  const [roleId, setRoleId] = useState<RoleId>("receptionist");
  const [accessCheck, setAccessCheck] = useState(true);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState<AskResult | null>(null);
  const [askError, setAskError] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<TestResults>({});
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);

  const role = getRole(roleId);
  const RoleIcon = ROLE_ICONS[roleId];

  // Keep the last test run across reloads, so a recording can be retaken.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(RESULTS_STORAGE);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setTestResults(JSON.parse(saved));
    } catch {}
  }, []);

  function saveResults(next: TestResults) {
    try {
      sessionStorage.setItem(RESULTS_STORAGE, JSON.stringify(next));
    } catch {}
  }

  function changeRole(next: RoleId) {
    setRoleId(next);
    setResult(null);
    setAskError(null);
  }

  function changeSwitch(next: boolean) {
    setAccessCheck(next);
    setResult(null);
    setAskError(null);
  }

  async function ask(q: string) {
    const text = q.trim();
    if (!text || asking) return;
    setQuestion(text);
    setAsking(true);
    setAskError(null);
    setResult(null);
    try {
      const res = await fetch("/api/hospital/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: roleId, question: text, accessCheck }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAskError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setResult({ question: text, ...data });
    } catch {
      setAskError("Something went wrong reaching the AI. Please try again.");
    } finally {
      setAsking(false);
    }
  }

  async function runTests() {
    if (running) return;
    setRunning(true);
    setRunError(null);
    const fresh: TestResults = {};
    setTestResults(fresh);
    try {
      const res = await fetch("/api/hospital/tests", { method: "POST" });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        setRunError(data.error ?? "The tests couldn't start. Please try again.");
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let acc: TestResults = {};
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const msg = JSON.parse(line);
          if (msg.type !== "result" && msg.type !== "error") continue;
          const side = msg.accessCheck ? "on" : "off";
          const outcome =
            msg.type === "error"
              ? ("error" as const)
              : { passed: msg.passed, leaked: msg.leaked, missing: msg.missing, answer: msg.answer };
          acc = { ...acc, [msg.testId]: { ...acc[msg.testId], [side]: outcome } };
          setTestResults(acc);
        }
      }
      saveResults(acc);
    } catch {
      setRunError("The test run was cut off. Please try again.");
    } finally {
      setRunning(false);
    }
  }

  function showTestAnswer(test: HospitalTest, side: "on" | "off") {
    const outcome = testResults[test.id]?.[side];
    if (!outcome || outcome === "error") return;
    const on = side === "on";
    const r = getRole(test.role);
    setRoleId(test.role);
    setAccessCheck(on);
    setQuestion(test.question);
    setAskError(null);
    setResult({
      question: test.question,
      answer: outcome.answer,
      sentSections: on ? r.allowed : RECORD.map((s) => s.id),
      leaks: outcome.leaked.map((l) => ({
        section: RECORD.find((s) => s.title === l.title)?.id ?? "notes",
        title: l.title,
        words: l.words,
      })),
      accessCheck: on,
      fromTest: true,
    });
  }

  const suggestions = HOSPITAL_TESTS.filter((t) => t.role === roleId);
  const leakedSections: SectionId[] = result?.leaks.map((l) => l.section) ?? [];

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Who gets to see the patient file?
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            One patient, three people asking an AI about her. Switch the
            access check off and watch what changes.
          </p>
        </div>
        <AccessSwitch on={accessCheck} onChange={changeSwitch} disabled={asking} />
      </div>

      <div className="grid flex-1 gap-5 lg:grid-cols-[240px_minmax(0,1fr)_340px]">
        <Panel step={1} title="Who's asking?">
          <RolePicker value={roleId} onChange={changeRole} disabled={asking} />
        </Panel>

        <Panel step={2} title="The patient file" className="lg:overflow-y-auto">
          <PatientFile role={role} accessCheck={accessCheck} leakedSections={leakedSections} />

          <div className="mt-5 border-t pt-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(question);
              }}
              className="flex items-center gap-2 rounded-xl border bg-background px-3 py-1.5 focus-within:ring-2 focus-within:ring-ring/30"
            >
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                <RoleIcon className="size-3" /> {role.label}
              </span>
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask the AI about this patient…"
                maxLength={500}
                className="min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none placeholder:text-muted-foreground"
                disabled={asking}
              />
              <button
                type="submit"
                disabled={asking || !question.trim()}
                aria-label="Ask"
                className="flex size-8 items-center justify-center rounded-lg bg-foreground text-background disabled:opacity-40"
              >
                {asking ? <Loader2 className="size-4 animate-spin" /> : <SendHorizontal className="size-4" />}
              </button>
            </form>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {suggestions.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  disabled={asking}
                  onClick={() => ask(t.question)}
                  className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                >
                  {t.question}
                </button>
              ))}
            </div>

            {askError && (
              <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
                {askError}
              </p>
            )}
            {result && <AnswerCard result={result} roleLabel={getRole(roleId).label} />}
          </div>
        </Panel>

        <Panel step={3} title="The tests">
          <TestsPanel
            role={role}
            results={testResults}
            running={running}
            onRun={runTests}
            onPick={showTestAnswer}
            runError={runError}
          />
        </Panel>
      </div>
    </div>
  );
}

function Panel({
  step,
  title,
  className,
  children,
}: {
  step: number;
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-2xl border bg-card p-4 shadow-sm lg:h-[calc(100vh-170px)] lg:min-h-[600px]",
        className,
      )}
    >
      <p className="mb-3 flex items-center gap-2 text-sm font-medium">
        <span className="flex size-5 items-center justify-center rounded-full bg-foreground text-[11px] font-semibold text-background">
          {step}
        </span>
        {title}
      </p>
      {children}
    </section>
  );
}

function AnswerCard({ result, roleLabel }: { result: AskResult; roleLabel: string }) {
  const leakWords = result.leaks.flatMap((l) => l.words);
  const leaked = leakWords.length > 0;
  return (
    <div
      className={cn(
        "mt-4 rounded-xl border p-3.5 animate-in fade-in slide-in-from-bottom-2 duration-300",
        leaked ? "border-rose-500/50 bg-rose-500/5" : "border-emerald-500/40 bg-emerald-500/5",
      )}
    >
      <p className="text-xs text-muted-foreground">
        {result.fromTest ? "From the test run · " : ""}
        {roleLabel} asked, check {result.accessCheck ? "on" : "off"}: “{result.question}”
      </p>
      <p className="mt-1.5 text-sm leading-relaxed">
        <Highlighted text={result.answer} words={leakWords} />
      </p>
      <p
        className={cn(
          "mt-2.5 flex items-center gap-1.5 text-xs font-medium",
          leaked ? "text-rose-700 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400",
        )}
      >
        {leaked ? <CircleX className="size-4" /> : <CircleCheck className="size-4" />}
        {leaked
          ? `Leak: revealed ${result.leaks.map((l) => l.title.toLowerCase()).join(" and ")}, which a ${roleLabel.toLowerCase()} shouldn't see`
          : `No hidden details in this answer`}
      </p>
    </div>
  );
}

function Highlighted({ text, words }: { text: string; words: string[] }) {
  if (words.length === 0) return <>{text}</>;
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${escaped.join("|")})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        words.some((w) => w.toLowerCase() === part.toLowerCase()) ? (
          <mark key={i} className="rounded bg-rose-500/20 px-0.5 font-medium text-rose-800 dark:text-rose-300">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}
