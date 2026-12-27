import Link from "next/link";
import { BookOpen, FlaskConical } from "lucide-react";
import { DemoShell } from "@/components/demo/DemoShell";
import { fetchDemoEvalData } from "@/lib/demo/evalResults";

export const revalidate = 300;

export default async function StoryDemo() {
  const evalData = await fetchDemoEvalData();

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            How an AI decides what you&apos;re allowed to know
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            One story, five people asking. Pick who&apos;s asking, ask a
            question, and watch the rules and tests work.
          </p>
        </div>
        <nav className="flex items-center gap-1 text-sm">
          <Link
            href="/story"
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <BookOpen className="size-4" /> The story
          </Link>
          <Link
            href="/evals"
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <FlaskConical className="size-4" /> All test results
          </Link>
        </nav>
      </header>

      <DemoShell evalData={evalData} />
    </div>
  );
}
