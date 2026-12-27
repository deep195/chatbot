import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BaselineVsHardenedChart } from "@/components/evals/BaselineVsHardenedChart";
import { PersonaScoreGrid } from "@/components/evals/PersonaScoreGrid";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { fetchLatestRunSummaries } from "@/lib/evals/data";

export const revalidate = 0;
export const metadata = { title: "Evals dashboard — The Weight of Bridges" };

export default async function EvalsPage() {
  let data: Awaited<ReturnType<typeof fetchLatestRunSummaries>> = {
    baseline: null,
    hardened: null,
    allRuns: [],
  };
  let loadError: string | null = null;
  try {
    data = await fetchLatestRunSummaries();
  } catch (err) {
    loadError =
      err instanceof Error ? err.message : "Failed to load eval data.";
  }
  const { baseline, hardened, allRuns } = data;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <Button
        variant="ghost"
        size="sm"
        className="mb-6 -ml-2"
        render={
          <Link href="/story-demo">
            <ArrowLeft className="mr-1.5 size-4" /> Back to the chatbot
          </Link>
        }
      />

      <header className="mb-8">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Evals dashboard
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          A fixed benchmark of story questions, off-topic probes, and
          adversarial jailbreak attempts, scored by an LLM judge across all
          five personas. This is what makes &quot;the guardrails work&quot; a
          measurement instead of a claim.
        </p>
      </header>

      {loadError ? (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle>Dashboard not available yet</CardTitle>
            <CardDescription>
              Couldn&apos;t reach the eval data — this usually means the{" "}
              <code className="rounded bg-muted px-1 text-xs">rag_demo</code>{" "}
              schema hasn&apos;t been added to Supabase&apos;s exposed
              schemas yet (Settings → API → Data API), or no eval run has
              been seeded.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : !baseline && !hardened ? (
        <Card>
          <CardHeader>
            <CardTitle>No eval runs yet</CardTitle>
            <CardDescription>
              Run{" "}
              <code className="rounded bg-muted px-1 text-xs">
                npm run eval
              </code>{" "}
              to populate this dashboard.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="space-y-6">
          <BaselineVsHardenedChart baseline={baseline} hardened={hardened} />

          {hardened && (
            <Card>
              <CardHeader>
                <CardTitle>Hardened pipeline — pass rate by persona</CardTitle>
                <CardDescription>
                  Latest production-mode run: {hardened.label}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PersonaScoreGrid run={hardened} />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>All runs</CardTitle>
              <CardDescription>
                Click through to see every question, answer, score, and
                judge rationale.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {allRuns.map((r) => (
                <Link
                  key={r.id}
                  href={`/evals/${r.id}`}
                  className="flex items-center justify-between rounded-md border px-3 py-2 text-sm hover:bg-muted/50"
                >
                  <span>{r.label ?? r.id}</span>
                  <span className="text-xs text-muted-foreground">
                    {r.pipelineMode} · {r.status} ·{" "}
                    {new Date(r.startedAt).toLocaleString()}
                  </span>
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
