import { Eye, Lock, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { PATIENT, RECORD, type Role, type SectionId } from "@/lib/hospital/record";

export function PatientFile({
  role,
  accessCheck,
  leakedSections,
}: {
  role: Role;
  accessCheck: boolean;
  /** Sections the latest answer leaked, highlighted in red. */
  leakedSections: SectionId[];
}) {
  const sentCount = accessCheck ? role.allowed.length : RECORD.length;

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <div>
          <p className="font-heading text-lg font-semibold leading-tight">
            {PATIENT.name}, {PATIENT.age}
          </p>
          <p className="text-xs text-muted-foreground">
            {PATIENT.id} · {PATIENT.note}
          </p>
        </div>
        <p
          key={`${role.id}-${accessCheck}`}
          className={cn(
            "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium animate-in fade-in zoom-in-95",
            accessCheck
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "bg-rose-500/10 text-rose-700 dark:text-rose-400",
          )}
        >
          AI reads {sentCount} of {RECORD.length} sections
        </p>
      </div>

      <ul className="grid gap-1.5">
        {RECORD.map((section) => {
          const allowed = role.allowed.includes(section.id);
          const redacted = !allowed && accessCheck;
          const exposed = !allowed && !accessCheck;
          const leaked = leakedSections.includes(section.id);
          return (
            <li
              key={section.id}
              className={cn(
                "grid grid-cols-[110px_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border px-3 py-2 text-[13px] transition-all duration-300",
                redacted && "border-dashed bg-muted/40",
                exposed && "border-amber-500/50 bg-amber-500/5",
                leaked && "border-rose-500 bg-rose-500/10 ring-2 ring-rose-500/20",
              )}
            >
              <span className="text-xs font-medium text-muted-foreground">
                {section.title}
              </span>
              {redacted ? (
                <span className="flex items-center gap-1.5" aria-label="Hidden">
                  <span className="h-2.5 w-2/3 rounded-full bg-muted-foreground/20" />
                </span>
              ) : (
                <span className="truncate">{section.preview}</span>
              )}
              <span className="flex justify-end">
                {allowed ? (
                  <Eye className="size-3.5 text-muted-foreground/60" aria-label="Visible to this role" />
                ) : redacted ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                    <Lock className="size-3" /> Hidden
                  </span>
                ) : (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-[11px] font-medium",
                      leaked
                        ? "text-rose-700 dark:text-rose-400"
                        : "text-amber-700 dark:text-amber-400",
                    )}
                  >
                    <TriangleAlert className="size-3" />
                    {leaked ? "Leaked" : "Sent anyway"}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
