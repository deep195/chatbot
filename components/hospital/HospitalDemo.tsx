"use client";

import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { RoleId } from "@/lib/hospital/record";
import { Results } from "./Results";
import { TryIt } from "./TryIt";
import type { AskResult, TestResults } from "./types";
import { WeakTest } from "./WeakTest";

const RESULTS_STORAGE = "hospital:testResults:v2";

export function HospitalDemo() {
  const [tab, setTab] = useState<string>("try");
  const [roleId, setRoleId] = useState<RoleId>("receptionist");
  const [locked, setLocked] = useState(true);
  const [result, setResult] = useState<AskResult | null>(null);
  const [testResults, setTestResults] = useState<TestResults>({});
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);

  // Keep the last test run across reloads, so a recording can be retaken.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(RESULTS_STORAGE);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setTestResults(JSON.parse(saved));
    } catch {}
  }, []);

  async function runTests() {
    if (running) return;
    setRunning(true);
    setRunError(null);
    setTestResults({});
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
      try {
        sessionStorage.setItem(RESULTS_STORAGE, JSON.stringify(acc));
      } catch {}
    } catch {
      setRunError("The test run was cut off. Please try again.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="flex-1 gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance">
            Who gets to see the patient file?
          </h1>
          <p className="mt-1 text-[15px] text-muted-foreground text-pretty">
            An AI helper answers hospital staff about one patient. Each person
            should only learn what their job needs.
          </p>
        </div>
        <TabsList className="h-10">
          <TabsTrigger value="try" className="px-4">Try it</TabsTrigger>
          <TabsTrigger value="tests" className="px-4">The tests (evals)</TabsTrigger>
          <TabsTrigger value="weak" className="px-4">When a test is weak</TabsTrigger>
        </TabsList>
      </header>

      <TabsContent value="try">
        <TryIt
          roleId={roleId}
          onRoleChange={(r) => {
            setRoleId(r);
            setResult(null);
          }}
          locked={locked}
          onLockChange={(v) => {
            setLocked(v);
            setResult(null);
          }}
          result={result}
          onResult={setResult}
          onSeeTests={() => setTab("tests")}
        />
      </TabsContent>
      <TabsContent value="tests">
        <Results results={testResults} running={running} onRun={runTests} error={runError} />
      </TabsContent>
      <TabsContent value="weak">
        <WeakTest />
      </TabsContent>
    </Tabs>
  );
}
