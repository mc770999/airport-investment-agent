import messages from '@/common/messages/en.json';
import type { AirportMessage } from '@/common/types/airport-message';
import { cn } from '@/front/lib/utils';
import { SURFACE } from '../constants';
import { useConversations } from '../hooks/use-conversations';
import { ChoicesCard } from './choices-card';
import { FileCard } from './file-card';
import { ToolResultCard } from './tool-result-card';
import { StatusText } from './status-text';

type ToolPart = Extract<AirportMessage['parts'][number], { type: `tool-${string}` }>;

export function ToolMessage({ part: { state, output }, isLast }: { part: ToolPart; isLast: boolean }) {
  const { answering, isOwner } = useConversations();
  if (state === 'output-error') return null;
  if (state !== 'output-available') return answering ? <StatusText text={messages.tools.working} /> : null;
  if (!output.ok) return <p role="alert" className={cn(SURFACE, 'w-fit text-destructive')}>{messages.errors[output.code]}</p>;

  switch (output.data.kind) {
    case 'table': return <ToolResultCard {...output.data} />;
    case 'file': return <FileCard {...output.data} />;
    case 'weights':
    case 'congestionWeights':
    case 'longFlightRules':
    case 'veryFullLimit': return <StatusText text={output.data.text} />;
    case 'choices': return <ChoicesCard {...output.data} canChoose={isLast && isOwner && !answering} />;
  }
}
