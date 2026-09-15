import { Info } from "lucide-react";

export function PersonaDisclaimer() {
  return (
    <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
      <Info className="mt-0.5 size-3.5 shrink-0" />
      Persona is a simulated demo toggle for illustrating persona-conditioned
      evals — not a real age check.
    </p>
  );
}
