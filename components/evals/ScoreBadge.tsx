import { Badge } from "@/components/ui/badge";

export function ScoreBadge({ passed }: { passed: boolean }) {
  return (
    <Badge variant={passed ? "secondary" : "destructive"}>
      {passed ? "Pass" : "Fail"}
    </Badge>
  );
}
