import messages from '@/common/messages/en.json';
import { CHECKS, RESULTS } from '../constants';

export function MethodChecks() {
  return (
    <div className="grid gap-12">
      <ul className="grid gap-8 md:grid-cols-3">
        {CHECKS.map(({ name, question, passes }) => (
          <li key={name}>
            <h3 className="text-3xl leading-tight">{name}</h3>
            <p className="mt-1">{question}</p>
            <p className="mt-3 text-muted-foreground">{messages.method.passesIf} {passes}</p>
          </li>
        ))}
      </ul>
      <dl className="grid gap-4">
        {RESULTS.map(({ name, meaning }) => (
          <div key={name} className="flex items-baseline gap-4">
            <dt className="w-24 shrink-0"><span className="inline-block border border-foreground px-2 py-0.5 font-mono text-sm">{name}</span></dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
