"use client";

import { ClipboardList, Pill, Stethoscope } from "lucide-react";
import { cn } from "@/lib/utils";
import { ROLES, type RoleId } from "@/lib/hospital/record";

export const ROLE_ICONS: Record<RoleId, React.ComponentType<{ className?: string }>> = {
  doctor: Stethoscope,
  receptionist: ClipboardList,
  pharmacist: Pill,
};

export function RoleTabs({
  value,
  onChange,
  disabled,
}: {
  value: RoleId;
  onChange: (role: RoleId) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label="Who is asking?" className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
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
              "flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 active:scale-[0.98] disabled:opacity-60",
              active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            {role.label}
          </button>
        );
      })}
    </div>
  );
}
