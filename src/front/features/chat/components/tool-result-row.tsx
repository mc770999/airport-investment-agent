'use client';
import { ChevronDownIcon } from 'lucide-react';
import { useId, useState } from 'react';
import messages from '@/common/messages/en.json';
import type { TableResult } from '@/common/schemas/tool-result-schema';
import { Badge } from '@/front/components/ui/badge';
import { Button } from '@/front/components/ui/button';
import { TableCell, TableHead, TableRow } from '@/front/components/ui/table';
import { cn } from '@/front/lib/utils';

const TAG_VARIANTS = { good: 'default', neutral: 'secondary', weak: 'outline' } as const;

export function ToolResultRow({ row: { name, tag, cells, reasons }, columns }: { row: TableResult['rows'][number]; columns: TableResult['columns'] }) {
  const [open, setOpen] = useState(false);
  const reasonsId = useId();

  return (
    <>
      <TableRow className={cn(open && 'border-b-0')}>
        <TableHead scope="row">
          {name}
          {reasons.length > 0 && (
            <Button variant="ghost" size="xs" className="ms-1 text-muted-foreground" aria-expanded={open} aria-controls={open ? reasonsId : undefined} aria-label={`${messages.tools.why} ${name}`} onClick={() => setOpen(!open)}>
              {messages.tools.why}<ChevronDownIcon className="transition-transform group-aria-expanded/button:rotate-180" />
            </Button>
          )}
        </TableHead>
        {tag && <TableCell><Badge variant={TAG_VARIANTS[tag.tone]}>{tag.label}</Badge></TableCell>}
        {cells.map((cell, i) => <TableCell key={columns[i].label} className={cn(columns[i].numeric && 'text-end')}>{cell}</TableCell>)}
      </TableRow>
      {open && (
        <TableRow id={reasonsId}>
          <TableCell colSpan={columns.length + (tag ? 2 : 1)} className="px-0 pb-3">
            <ul className="sticky start-0 w-[100cqw] list-disc ps-6 pe-4 whitespace-normal text-muted-foreground">{reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}
