import messages from '@/common/messages/en.json';
import { FACTS } from '../constants';

export function MethodChecks() {
  return (
    <div className="grid gap-12">
      <ul className="grid gap-8 md:grid-cols-3">
        {FACTS.map(({ name, question, measure }) => (
          <li key={name}>
            <h3 className="text-3xl leading-tight">{name}</h3>
            <p className="mt-1">{question}</p>
            <p className="mt-3 text-muted-foreground">{measure}</p>
          </li>
        ))}
      </ul>
      <p>{messages.method.score}</p>
    </div>
  );
}
