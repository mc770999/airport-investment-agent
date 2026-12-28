import { isStaticToolUIPart } from 'ai';
import type { AirportMessage } from '@/common/types/airport-message';
import { ApiKeyMessage } from './api-key-message';
import { TextMessage } from './text-message';
import { ToolMessage } from './tool-message';

export function AgentMessagePart({ part, isLast }: { part: AirportMessage['parts'][number]; isLast: boolean }) {
  switch (part.type) {
    case 'text': return <TextMessage text={part.text} />;
    case 'data-apiKey': return <ApiKeyMessage data={part.data} />;
    default: return isStaticToolUIPart(part) ? <ToolMessage part={part} isLast={isLast} /> : null;
  }
}
