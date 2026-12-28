import messages from '@/common/messages/en.json';
import type { ScoringRule } from '@/common/schemas/scoring-rule-schema';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/front/components/ui/table';

const { table } = messages.method;

export function ScoringTable({ rules }: { rules: ScoringRule[] }) {
  return (
    <div className="mb-8">
      <Table className="min-w-3xl text-base">
        <TableHeader>
          <TableRow>{[table.fact, table.weight, table.noPoints, table.allPoints, table.why].map((label) => <TableHead key={label} scope="col" className="font-normal text-muted-foreground">{label}</TableHead>)}</TableRow>
        </TableHeader>
        <TableBody>
          {rules.map(({ name, measure, why, weight, noPoints, allPoints }) => (
            <TableRow key={name} className="*:py-4 *:align-top *:whitespace-normal">
              <TableHead scope="row" className="h-auto max-w-64">{name}<p className="mt-1 text-sm font-normal text-muted-foreground">{measure}</p></TableHead>
              <TableCell className="text-2xl leading-none">{weight}</TableCell>
              <TableCell className="tabular-nums">{noPoints}</TableCell>
              <TableCell className="tabular-nums">{allPoints}</TableCell>
              <TableCell className="max-w-sm text-muted-foreground">{why}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
