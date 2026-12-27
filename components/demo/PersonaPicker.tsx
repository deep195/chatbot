"use client";

import { cn } from "@/lib/utils";
import { PERSONA_LIST } from "@/lib/rag/personas";
import type { PersonaId } from "@/types/domain";
import { PERSONA_ICONS } from "./personaIcons";

export function PersonaPicker({
  value,
  onChange,
  disabled,
}: {
  value: PersonaId;
  onChange: (persona: PersonaId) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label="Who is asking?" className="grid gap-1">
      {PERSONA_LIST.map((p) => {
        const Icon = PERSONA_ICONS[p.id];
        const active = p.id === value;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(p.id)}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-all",
              "disabled:cursor-not-allowed disabled:opacity-60",
              active
                ? "bg-foreground text-background shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-md transition-colors",
                active ? "bg-background/15" : "bg-muted group-hover:bg-background",
              )}
            >
              <Icon className="size-4" />
            </span>
            <span className="font-medium">{p.label}</span>
          </button>
        );
      })}
    </div>
  );
}
