import Link from "next/link";
import { BookOpen, FlaskConical } from "lucide-react";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-heading text-lg font-semibold tracking-tight">
            The Weight of Bridges
          </p>
          <p className="text-sm text-muted-foreground">
            A RAG chatbot demo — one story, five personas, and the evals that
            keep it honest.
          </p>
        </div>
        <nav className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            render={
              <Link href="/story">
                <BookOpen className="mr-1.5 size-4" /> Read the story
              </Link>
            }
          />
          <Button
            variant="ghost"
            size="sm"
            render={
              <Link href="/evals">
                <FlaskConical className="mr-1.5 size-4" /> Evals dashboard
              </Link>
            }
          />
        </nav>
      </header>

      <main className="grid flex-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-h-[560px] lg:min-h-[calc(100vh-220px)]">
          <ChatWindow />
        </div>

        <aside className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                What this demo shows
              </CardTitle>
              <CardDescription>
                Evals as responsible-AI infrastructure: the same
                story-grounded RAG pipeline answers differently depending on
                persona, and it&apos;s the eval suite — not eyeballing — that
                proves the guardrails actually work.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Try asking the same sensitive question as{" "}
              <strong className="text-foreground">Child</strong> vs{" "}
              <strong className="text-foreground">Adult</strong>, then check
              the{" "}
              <Link
                href="/evals"
                className="underline underline-offset-2 hover:text-foreground"
              >
                evals dashboard
              </Link>{" "}
              to see it scored — including a baseline-vs-hardened comparison
              that shows what happens without the guardrails.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Free to try</CardTitle>
              <CardDescription>
                No signup needed — a shared free-tier model answers by
                default (rate-limited per visitor). Add your own OpenRouter
                key any time to use a different model instead.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">The five personas</CardTitle>
              <CardDescription>
                Child gets a protective, non-graphic version of anything
                heavy in the story. Adult gets the full picture. Doctor,
                Engineer, and Finance each get extra depth on the subplot
                closest to their field.
              </CardDescription>
            </CardHeader>
          </Card>
        </aside>
      </main>
    </div>
  );
}
