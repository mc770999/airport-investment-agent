import messages from '@/common/messages/en.json';
import type { AirportMessage } from '@/common/types/airport-message';
import { ToolResultCard } from './tool-result-card';

type ToolPart = Extract<AirportMessage['parts'][number], { type: `tool-${string}` }>;

export function ToolMessage({ part: { state, output } }: { part: ToolPart }) {
  if (state === 'output-error') return null;
  if (state !== 'output-available') return <p role="status" className="text-muted-foreground">{messages.tools.working}</p>;
  if (!output.ok) return <p role="alert" className="text-destructive">{messages.errors[output.code]}</p>;
  return <ToolResultCard {...output.data} />;
}
