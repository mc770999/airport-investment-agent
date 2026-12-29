import messages from '@/common/messages/en.json';
import type { ScoringRule } from '@/common/types/scoring-rule';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/front/components/ui/table';

const { table } = messages.method;

const CELL = 'max-md:flex max-md:items-baseline max-md:justify-between max-md:gap-4 max-md:py-1!';

const Label = ({ text }: { text: string }) => <span className="shrink-0 text-sm text-muted-foreground md:hidden">{text}</span>;

export function ScoringTable({ rules }: { rules: ScoringRule[] }) {
  return (
    <div className="border-t py-6">
      <Table className="text-base max-md:block md:min-w-3xl">
        <TableHeader className="max-md:sr-only">
          <TableRow>{[table.fact, table.weight, table.noPoints, table.allPoints, table.why].map((label) => <TableHead key={label} scope="col" className="font-normal text-muted-foreground">{label}</TableHead>)}</TableRow>
        </TableHeader>
        <TableBody className="max-md:block">
          {rules.map(({ name, measure, why, weight, noPoints, allPoints }) => (
            <TableRow key={name} className="*:py-4 *:align-top *:whitespace-normal max-md:block max-md:py-3">
              <TableHead scope="row" className="h-auto max-w-64 max-md:block max-md:max-w-none max-md:py-1!">{name}<p className="mt-1 text-sm font-normal text-muted-foreground">{measure}</p></TableHead>
              <TableCell className={`${CELL} text-2xl leading-none`}><Label text={table.weight} />{weight}</TableCell>
              <TableCell className={`${CELL} tabular-nums`}><Label text={table.noPoints} />{noPoints}</TableCell>
              <TableCell className={`${CELL} tabular-nums`}><Label text={table.allPoints} />{allPoints}</TableCell>
              <TableCell className="max-w-sm text-muted-foreground max-md:block max-md:max-w-none max-md:py-1!">{why}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
