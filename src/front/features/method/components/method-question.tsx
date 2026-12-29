import type { ReactNode } from 'react';
import messages from '@/common/messages/en.json';
import { MethodList } from './method-list';
import { MethodPart } from './method-part';

const { parts } = messages.method;

type Text = { question: string; shows: string; steps: string[]; real: string[]; estimates: string[]; choices: string[]; change: string[]; example: string; cannot: string[] };

export function MethodQuestion({ text, table }: { text: Text; table?: ReactNode }) {
  return (
    <>
      <p className="mb-8 max-w-3xl text-xl sm:text-2xl">{text.question}</p>
      <MethodPart title={parts.shows}><p>{text.shows}</p></MethodPart>
      <MethodPart title={parts.steps}><MethodList items={text.steps} numbered /></MethodPart>
      <MethodPart title={parts.numbers}>
        <div className="grid gap-6">
          {([[parts.real, text.real], [parts.estimates, text.estimates]] as const).map(([label, items]) => (
            <div key={label}>
              <h4 className="mb-3 w-fit rounded-full bg-muted px-3 py-1 text-sm">{label}</h4>
              <MethodList items={items} />
            </div>
          ))}
        </div>
      </MethodPart>
      <MethodPart title={parts.choices}><MethodList items={text.choices} /></MethodPart>
      {table}
      <MethodPart title={parts.change}>
        <MethodList items={text.change} />
        <p className="mt-4 text-muted-foreground">{parts.example}</p>
        <p className="mt-2 w-fit rounded-2xl bg-muted px-4 py-2">{text.example}</p>
      </MethodPart>
      <MethodPart title={parts.cannot}><MethodList items={text.cannot} /></MethodPart>
    </>
  );
}
