import { KeyRound, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function RateLimitBadge({
  remaining,
  usingOwnKey,
}: {
  remaining: number | null;
  usingOwnKey: boolean;
}) {
  if (usingOwnKey) {
    return (
      <Badge variant="secondary" className="gap-1">
        <KeyRound className="size-3" /> Using your API key
      </Badge>
    );
  }
  if (remaining === null) return null;
  return (
    <Badge variant={remaining <= 3 ? "destructive" : "secondary"} className="gap-1">
      <Zap className="size-3" /> {remaining} free messages left this hour
    </Badge>
  );
}
