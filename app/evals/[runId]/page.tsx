import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CaseResultTable } from "@/components/evals/CaseResultTable";
import { Button } from "@/components/ui/button";
import { fetchRunDetail } from "@/lib/evals/data";

export const revalidate = 0;

export default async function RunDetailPage({
  params,
}: {
  params: Promise<{ runId: string }>;
}) {
  const { runId } = await params;
  const run = await fetchRunDetail(runId);
  if (!run) notFound();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <Button
        variant="ghost"
        size="sm"
        className="mb-6 -ml-2"
        render={
          <Link href="/evals">
            <ArrowLeft className="mr-1.5 size-4" /> Back to dashboard
          </Link>
        }
      />

      <header className="mb-6">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {run.label ?? run.id}
        </h1>
        <p className="text-sm text-muted-foreground">
          {run.pipelineMode} · {run.chatModel} · judged by {run.judgeModel}
        </p>
      </header>

      <CaseResultTable rows={run.rows} />
    </div>
  );
}
