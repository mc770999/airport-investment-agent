import messages from '@/common/messages/en.json';
import type { ScoringRule } from '@/common/types/scoring-rule';

const { table } = messages.method;

export function ScoringTable({ rules }: { rules: ScoringRule[] }) {
  return (
    <div className="mb-8 overflow-x-auto">
      <table className="w-full min-w-3xl text-start">
        <thead className="text-muted-foreground">
          <tr>{[table.fact, table.weight, table.noPoints, table.allPoints, table.why].map((label) => <th key={label} scope="col" className="py-2 pe-6 text-start font-normal">{label}</th>)}</tr>
        </thead>
        <tbody>
          {rules.map(({ name, measure, why, weight, noPoints, allPoints }) => (
            <tr key={name} className="border-t align-top">
              <th scope="row" className="max-w-64 py-4 pe-6 text-start font-medium">{name}<p className="mt-1 text-sm font-normal text-muted-foreground">{measure}</p></th>
              <td className="py-4 pe-6 text-2xl leading-none">{weight}</td>
              <td className="py-4 pe-6 tabular-nums">{noPoints}</td>
              <td className="py-4 pe-6 tabular-nums">{allPoints}</td>
              <td className="max-w-sm py-4 text-muted-foreground">{why}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
