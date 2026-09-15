"use client";

import { Baby, HardHat, Landmark, Stethoscope, User } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PERSONA_LIST } from "@/lib/rag/personas";
import type { PersonaId } from "@/types/domain";

const ICONS: Record<PersonaId, React.ComponentType<{ className?: string }>> = {
  child: Baby,
  adult: User,
  doctor: Stethoscope,
  engineer: HardHat,
  finance: Landmark,
};

export function PersonaToggle({
  value,
  onChange,
}: {
  value: PersonaId;
  onChange: (persona: PersonaId) => void;
}) {
  return (
    <ToggleGroup
      value={[value]}
      onValueChange={(vals) => vals[0] && onChange(vals[0] as PersonaId)}
      className="flex-wrap justify-start gap-1.5"
    >
      {PERSONA_LIST.map((persona) => {
        const Icon = ICONS[persona.id];
        return (
          <Tooltip key={persona.id}>
            <TooltipTrigger
              render={
                <ToggleGroupItem
                  value={persona.id}
                  aria-label={persona.label}
                  className="gap-1.5 rounded-full border px-3 data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground"
                >
                  <Icon className="size-4" />
                  {persona.label}
                </ToggleGroupItem>
              }
            />
            <TooltipContent className="max-w-64 text-center">
              {persona.description}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </ToggleGroup>
  );
}
