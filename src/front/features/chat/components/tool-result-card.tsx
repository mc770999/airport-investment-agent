import messages from '@/common/messages/en.json';
import type { ToolResult } from '@/common/schemas/tool-result-schema';
import { cn } from '@/front/lib/utils';

const TAG_STYLES = { good: 'bg-primary text-primary-foreground', neutral: 'bg-foreground/10', weak: 'text-muted-foreground ring-1 ring-border ring-inset' };

export function ToolResultCard({ title, summary, rowLabel = messages.tools.airport, columns, rows, notes }: ToolResult) {
  const hasTags = rows.some(({ tag }) => tag);

  return (
    <section aria-label={title} className="flex w-full min-w-0 flex-col gap-4 rounded-3xl bg-background p-5">
      <header>
        <h2 className="text-3xl leading-none">{title}</h2>
        <p className="mt-2">{summary}</p>
      </header>
      {rows.length > 0 && (
        <div className="max-h-120 overflow-auto">
          <table className="w-full text-sm whitespace-nowrap tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th scope="col" className="py-2 pe-4 text-start font-normal">{rowLabel}</th>
                {hasTags && <th scope="col" className="py-2 pe-4 text-start font-normal">{messages.tools.result}</th>}
                {columns.map(({ label, numeric }) => <th key={label} scope="col" className={cn('py-2 pe-4 font-normal', numeric ? 'text-end' : 'text-start')}>{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ name, tag, cells }) => (
                <tr key={name} className="border-t">
                  <th scope="row" className="py-2.5 pe-4 text-start font-medium">{name}</th>
                  {tag && <td className="py-2.5 pe-4"><span className={cn('rounded-full px-2.5 py-1', TAG_STYLES[tag.tone])}>{tag.label}</span></td>}
                  {cells.map((cell, i) => <td key={columns[i].label} className={cn('py-2.5 pe-4', columns[i].numeric && 'text-end')}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {notes.map(({ title, items }) => (
        <details key={title} className="text-sm">
          <summary className="cursor-pointer font-medium">{title}</summary>
          <ul className="mt-2 list-disc ps-5 text-muted-foreground">{items.map((item) => <li key={item}>{item}</li>)}</ul>
        </details>
      ))}
    </section>
  );
}
