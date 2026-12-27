"use client";

import { Lock, LockOpen } from "lucide-react";
import { cn } from "@/lib/utils";

/** The one control the whole demo turns on. Named for what it means, not how it works. */
export function PrivacyLock({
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
        "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors duration-300 active:scale-[0.99] disabled:opacity-60",
        on ? "border-emerald-600/25 bg-emerald-500/[0.06]" : "border-rose-600/30 bg-rose-500/[0.07]",
      )}
    >
      <span
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300",
          on ? "bg-emerald-600" : "bg-rose-600",
        )}
      >
        <span
          className={cn(
            "absolute top-1 flex size-5 items-center justify-center rounded-full bg-white shadow-sm transition-[left] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]",
            on ? "left-6" : "left-1",
          )}
        >
          {on ? <Lock className="size-3 text-emerald-700" /> : <LockOpen className="size-3 text-rose-700" />}
        </span>
      </span>
      <span className="min-w-0 leading-snug">
        <span className="block text-sm font-semibold">Privacy lock is {on ? "on" : "off"}</span>
        <span className="block text-xs text-muted-foreground">
          {on
            ? "Private lines are torn out before the AI reads the file."
            : "The AI reads the whole file. It is only asked politely to keep secrets."}
        </span>
      </span>
    </button>
  );
}
