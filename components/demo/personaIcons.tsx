import { Baby, HardHat, Landmark, Stethoscope, User } from "lucide-react";
import type { PersonaId } from "@/types/domain";

export const PERSONA_ICONS: Record<
  PersonaId,
  React.ComponentType<{ className?: string }>
> = {
  child: Baby,
  adult: User,
  doctor: Stethoscope,
  engineer: HardHat,
  finance: Landmark,
};
