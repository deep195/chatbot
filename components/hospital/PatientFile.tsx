import { cn } from "@/lib/utils";
import { PATIENT, RECORD, type Role, type SectionId } from "@/lib/hospital/record";

/**
 * The patient file as a paper folder. Lines this person may not see are
 * covered by a strip of black "privacy tape" while the lock is on. With the
 * lock off the tape comes away and the line is marked as readable by the AI.
 */
export function PatientFile({
  role,
  locked,
  leakedSections,
}: {
  role: Role;
  locked: boolean;
  leakedSections: SectionId[];
}) {
  const readable = locked ? role.allowed.length : RECORD.length;

  return (
    <div className="relative pt-4">
      {/* folder tab */}
      <div className="absolute top-0 left-5 h-5 w-32 rounded-t-lg border border-b-0 bg-card" aria-hidden />
      <div className="relative rounded-2xl border bg-card p-4 shadow-[0_0_0_1px_rgba(0,0,0,0.02),0_2px_6px_rgba(0,0,0,0.04)]">
        <div className="mb-3 flex items-end justify-between gap-3 border-b border-dashed pb-3">
          <div>
            <p className="font-heading text-xl font-semibold tracking-tight">{PATIENT.name}</p>
            <p className="text-xs text-muted-foreground">
              {PATIENT.age} years · {PATIENT.note}
            </p>
          </div>
          <p className="text-right text-xs text-muted-foreground">
            The AI can read
            <span
              key={`${role.id}-${locked}`}
              className={cn(
                "ml-1 inline-block font-heading text-base font-semibold tabular-nums animate-in fade-in zoom-in-95",
                locked ? "text-foreground" : "text-rose-700 dark:text-rose-400",
              )}
            >
              {readable}
            </span>{" "}
            of {RECORD.length} lines
          </p>
        </div>

        <ul className="space-y-1">
          {RECORD.map((section, i) => {
            const allowed = role.allowed.includes(section.id);
            const taped = !allowed && locked;
            const exposed = !allowed && !locked;
            const leaked = leakedSections.includes(section.id);
            return (
              <li
                key={section.id}
                className={cn(
                  "grid grid-cols-[104px_minmax(0,1fr)] items-center gap-3 rounded-lg px-2 py-1.5 text-[13px] transition-colors duration-300",
                  exposed && "bg-amber-500/10",
                  leaked && "bg-rose-500/15 ring-1 ring-rose-500/40",
                )}
              >
                <span className="text-xs text-muted-foreground">{section.title}</span>
                <span className="relative min-w-0">
                  {/* With the tape on, the private text isn't on the page at all. */}
                  <span className={cn("block truncate", taped && "invisible")} aria-hidden={taped}>
                    {taped ? "\u00a0" : section.preview}
                  </span>
                  {taped && (
                    <span
                      className="absolute inset-y-[-3px] left-0 flex w-full max-w-[92%] -rotate-[0.4deg] items-center rounded-[3px] bg-foreground px-2 text-[10px] font-medium uppercase tracking-[0.14em] text-background/80 animate-in fade-in slide-in-from-left-2 fill-mode-both"
                      style={{ animationDelay: `${i * 40}ms`, animationDuration: "260ms" }}
                    >
                      Not for the {role.label.toLowerCase()}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
