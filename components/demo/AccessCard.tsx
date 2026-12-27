import { Check, EyeOff, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PERSONA_RULE_SUMMARY,
  STORY_TOPICS,
  topicAccess,
  type TopicAccess,
} from "@/lib/demo/access";
import type { Persona } from "@/types/domain";

const ACCESS_STYLE: Record<
  TopicAccess,
  { label: string; icon: React.ComponentType<{ className?: string }>; className: string }
> = {
  focus: {
    label: "Focus",
    icon: Star,
    className: "bg-primary/10 text-primary",
  },
  full: {
    label: "Allowed",
    icon: Check,
    className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  },
  blocked: {
    label: "Hidden",
    icon: EyeOff,
    className: "bg-rose-500/10 text-rose-700 dark:text-rose-400",
  },
};

export function AccessCard({ persona }: { persona: Persona }) {
  return (
    <section
      key={persona.id}
      className="min-w-0 animate-in fade-in slide-in-from-bottom-1 duration-300"
    >
      <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        What {persona.label} can read
      </p>
      <p className="mb-3 text-sm leading-snug text-foreground/80">
        {PERSONA_RULE_SUMMARY[persona.id]}
      </p>
      <ul className="grid gap-1.5">
        {STORY_TOPICS.map((topic) => {
          const access = topicAccess(persona, topic);
          const style = ACCESS_STYLE[access];
          const Icon = style.icon;
          return (
            <li
              key={topic.id}
              className={cn(
                "flex min-w-0 items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[13px] transition-colors",
                access === "blocked" && "border-dashed",
              )}
            >
              <span
                className={cn(
                  "min-w-0 truncate",
                  access === "blocked" && "text-muted-foreground line-through decoration-muted-foreground/40",
                )}
                title={`Chapters ${topic.chapters.join(", ")}`}
              >
                {topic.label}
              </span>
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
                  style.className,
                )}
              >
                <Icon className="size-3" />
                {style.label}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
