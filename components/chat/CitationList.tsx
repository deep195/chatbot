import { BookOpen } from "lucide-react";
import type { Citation } from "@/types/domain";

export function CitationList({ citations }: { citations: Citation[] }) {
  if (citations.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {citations.map((c, i) => (
        <span
          key={i}
          title={c.snippet}
          className="inline-flex items-center gap-1 rounded-full border bg-muted/60 px-2 py-0.5 text-[11px] text-muted-foreground"
        >
          <BookOpen className="size-3" /> Chapter {c.chapter}
        </span>
      ))}
    </div>
  );
}
