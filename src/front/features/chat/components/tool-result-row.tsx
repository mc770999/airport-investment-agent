'use client';
import { ChevronDownIcon } from 'lucide-react';
import { useId, useState } from 'react';
import messages from '@/common/messages/en.json';
import type { TableResult } from '@/common/schemas/tool-result-schema';
import { cn } from '@/front/lib/utils';

const TAG_STYLES = { good: 'bg-primary text-primary-foreground', neutral: 'bg-foreground/10', weak: 'text-muted-foreground ring-1 ring-border ring-inset' };

export function ToolResultRow({ row: { name, tag, cells, reasons }, columns }: { row: TableResult['rows'][number]; columns: TableResult['columns'] }) {
  const [open, setOpen] = useState(false);
  const reasonsId = useId();

  return (
    <>
      <tr className="border-t">
        <th scope="row" className="py-2.5 pe-4 text-start font-medium">
          {name}
          {reasons.length > 0 && (
            <button type="button" aria-expanded={open} aria-controls={reasonsId} aria-label={`${messages.tools.why} ${name}`} onClick={() => setOpen(!open)} className="ms-2 inline-flex cursor-pointer items-center gap-0.5 rounded-sm font-normal text-muted-foreground hover:text-foreground">
              {messages.tools.why}<ChevronDownIcon className={cn('size-3.5 transition-transform', open && 'rotate-180')} />
            </button>
          )}
        </th>
        {tag && <td className="py-2.5 pe-4"><span className={cn('rounded-full px-2.5 py-1', TAG_STYLES[tag.tone])}>{tag.label}</span></td>}
        {cells.map((cell, i) => <td key={columns[i].label} className={cn('py-2.5 pe-4', columns[i].numeric && 'text-end')}>{cell}</td>)}
      </tr>
      <tr id={reasonsId} hidden={!open}>
        <td colSpan={columns.length + (tag ? 2 : 1)} className="pb-3">
          <ul className="sticky start-0 w-[100cqw] list-disc ps-5 pe-4 whitespace-normal text-muted-foreground">{reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
        </td>
      </tr>
    </>
  );
}
