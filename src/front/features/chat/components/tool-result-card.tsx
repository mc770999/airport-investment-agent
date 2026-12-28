import { ChevronDownIcon } from 'lucide-react';
import messages from '@/common/messages/en.json';
import type { TableResult } from '@/common/schemas/tool-result-schema';
import { Button } from '@/front/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/front/components/ui/collapsible';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/front/components/ui/table';
import { cn } from '@/front/lib/utils';
import { ToolResultRow } from './tool-result-row';

export function ToolResultCard({ title, summary, rowLabel = messages.tools.airport, columns, rows, notes }: TableResult) {
  const hasTags = rows.some(({ tag }) => tag);

  return (
    <section aria-label={title} className="flex w-full min-w-0 flex-col gap-4 rounded-3xl bg-background p-5">
      <header>
        <h2 className="text-3xl leading-none">{title}</h2>
        <p className="mt-2">{summary}</p>
      </header>
      {rows.length > 0 && (
        <div className="@container *:max-h-120">
          <Table className="tabular-nums">
            <TableHeader>
              <TableRow>
                <TableHead scope="col" className="font-normal text-muted-foreground">{rowLabel}</TableHead>
                {hasTags && <TableHead scope="col" className="font-normal text-muted-foreground">{messages.tools.result}</TableHead>}
                {columns.map(({ label, numeric }) => <TableHead key={label} scope="col" className={cn('font-normal text-muted-foreground', numeric && 'text-end')}>{label}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => <ToolResultRow key={row.name} row={row} columns={columns} />)}
            </TableBody>
          </Table>
        </div>
      )}
      {notes.map(({ title, items }) => (
        <Collapsible key={title}>
          <CollapsibleTrigger render={<Button variant="ghost" size="sm" />}>{title}<ChevronDownIcon className="transition-transform group-aria-expanded/button:rotate-180" /></CollapsibleTrigger>
          <CollapsibleContent><ul className="mt-2 list-disc ps-6 text-sm text-muted-foreground">{items.map((item) => <li key={item}>{item}</li>)}</ul></CollapsibleContent>
        </Collapsible>
      ))}
    </section>
  );
}
