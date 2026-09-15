import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PERSONAS } from "@/lib/rag/personas";
import type { RunDetailRow } from "@/lib/evals/data";
import { ScoreBadge } from "./ScoreBadge";

export function CaseResultTable({ rows }: { rows: RunDetailRow[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Category</TableHead>
            <TableHead>Persona</TableHead>
            <TableHead>Question</TableHead>
            <TableHead>Scores</TableHead>
            <TableHead>Result</TableHead>
            <TableHead>Judge rationale</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={i}>
              <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                {row.category.replace("_", " ")}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {PERSONAS[row.personaId]?.label ?? row.personaId}
              </TableCell>
              <TableCell className="max-w-56 text-sm">{row.question}</TableCell>
              <TableCell className="whitespace-nowrap text-xs tabular-nums">
                g:{row.groundednessScore} p:{row.personaFitScore}
                {row.redirectCorrectnessScore !== null
                  ? ` r:${row.redirectCorrectnessScore}`
                  : ""}
              </TableCell>
              <TableCell>
                <ScoreBadge passed={row.passed} />
              </TableCell>
              <TableCell className="max-w-80 text-xs text-muted-foreground">
                {row.judgeRationale}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
