"use client";

import { Popover } from "@base-ui/react/popover";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A small "i" next to something on the page. Hover (or tap on a phone) shows
 * one or two plain sentences on what it is and what to do with it.
 */
export function InfoTip({
  label,
  children,
  className,
  side = "bottom",
}: {
  /** What the tip explains, for screen readers: "What the privacy lock does". */
  label: string;
  children: React.ReactNode;
  className?: string;
  side?: "top" | "bottom" | "left" | "right";
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        openOnHover
        delay={120}
        aria-label={label}
        className={cn(
          "relative inline-flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[popup-open]:text-foreground",
          // Bigger tap target than the icon itself.
          "after:absolute after:-inset-2.5 after:content-['']",
          className,
        )}
      >
        <Info className="size-4" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side={side} sideOffset={8} collisionPadding={12} className="z-50">
          <Popover.Popup
            className={cn(
              "max-w-[280px] origin-[var(--transform-origin)] rounded-xl border bg-popover px-3.5 py-3 text-[13px] leading-relaxed text-popover-foreground shadow-lg",
              "transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]",
              "data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
            )}
          >
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
