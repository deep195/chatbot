"use client";

import { ClipboardList, Pill, Stethoscope } from "lucide-react";
import { cn } from "@/lib/utils";
import { ROLES, type RoleId } from "@/lib/hospital/record";

export const ROLE_ICONS: Record<RoleId, React.ComponentType<{ className?: string }>> = {
  doctor: Stethoscope,
  receptionist: ClipboardList,
  pharmacist: Pill,
};

export function RolePicker({
  value,
  onChange,
  disabled,
}: {
  value: RoleId;
  onChange: (role: RoleId) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label="Who is asking?" className="grid gap-1.5">
      {ROLES.map((role) => {
        const Icon = ROLE_ICONS[role.id];
        const active = role.id === value;
        return (
          <button
            key={role.id}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(role.id)}
            className={cn(
              "rounded-xl border px-3 py-2.5 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60",
              active
                ? "border-foreground bg-foreground text-background shadow-sm"
                : "border-transparent hover:border-border hover:bg-muted",
            )}
          >
            <span className="flex items-center gap-2.5 text-sm font-medium">
              <Icon className="size-4" />
              {role.label}
            </span>
            {active && (
              <span className="mt-1 block text-xs leading-snug text-background/70 animate-in fade-in">
                {role.why}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
