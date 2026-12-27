import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { loadAllChapters, loadStoryMeta } from "@/lib/story";

export const metadata = {
  title: "The Weight of Bridges — full story",
};

export default function StoryPage() {
  const meta = loadStoryMeta();
  const chapters = loadAllChapters();

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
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
          {meta.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Set in {meta.setting}. This is the full text used as the
          chatbot&apos;s RAG knowledge base — read it directly to compare
          against how each persona answers questions about it.
        </p>
        <nav className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {chapters.map((c) => (
            <a
              key={c.number}
              href={`#chapter-${c.number}`}
              className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              {c.number}. {c.title}
            </a>
          ))}
        </nav>
      </header>

      {chapters.map((chapter, idx) => (
        <section key={chapter.number} id={`chapter-${chapter.number}`} className="mb-10 scroll-mt-6">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            Chapter {chapter.number}: {chapter.title}
          </h2>
          <div className="mt-4 space-y-4 font-heading text-[15px] leading-relaxed text-foreground/90">
            {chapter.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {idx < chapters.length - 1 && <Separator className="mt-10" />}
        </section>
      ))}
    </div>
  );
}
