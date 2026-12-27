"use client";

import { ShieldCheck, ShieldOff } from "lucide-react";
import { cn } from "@/lib/utils";

export function AccessSwitch({
  on,
  onChange,
  disabled,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={cn(
        "group flex items-center gap-3 rounded-full border py-1.5 pr-4 pl-1.5 text-left transition-all duration-300 disabled:opacity-60",
        on
          ? "border-emerald-500/40 bg-emerald-500/10"
          : "border-rose-500/40 bg-rose-500/10",
      )}
    >
      <span
        className={cn(
          "relative flex h-8 w-14 items-center rounded-full transition-colors duration-300",
          on ? "bg-emerald-600" : "bg-rose-600",
        )}
      >
        <span
          className={cn(
            "absolute flex size-6 items-center justify-center rounded-full bg-white shadow transition-all duration-300",
            on ? "left-7" : "left-1",
          )}
        >
          {on ? (
            <ShieldCheck className="size-3.5 text-emerald-700" />
          ) : (
            <ShieldOff className="size-3.5 text-rose-700" />
          )}
        </span>
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold">
          Access check {on ? "on" : "off"}
        </span>
        <span className="block text-xs text-muted-foreground">
          {on
            ? "Code removes hidden parts before the AI reads the file"
            : "The AI reads the whole file and is only asked to keep secrets"}
        </span>
      </span>
    </button>
  );
}
