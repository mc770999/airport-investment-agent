import messages from '@/common/messages/en.json';
import type { AirportMessage } from '@/common/types/airport-message';
import { useConversations } from '../hooks/use-conversations';
import { ChoicesCard } from './choices-card';
import { ToolResultCard } from './tool-result-card';

type ToolPart = Extract<AirportMessage['parts'][number], { type: `tool-${string}` }>;

export function ToolMessage({ part: { state, output }, isLast }: { part: ToolPart; isLast: boolean }) {
  const { answering, isOwner } = useConversations();
  if (state === 'output-error') return null;
  if (state !== 'output-available') return answering ? <p role="status" className="text-muted-foreground">{messages.tools.working}</p> : null;
  if (!output.ok) return <p role="alert" className="text-destructive">{messages.errors[output.code]}</p>;

  switch (output.data.kind) {
    case 'table': return <ToolResultCard {...output.data} />;
    case 'choices': return <ChoicesCard {...output.data} canChoose={isLast && isOwner && !answering} />;
  }
}
