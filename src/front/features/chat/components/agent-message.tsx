import type { AirportMessage } from '@/common/types/airport-message';
import { Message, MessageContent, MessageFooter } from '@/front/components/ui/message';
import { SHOWN_ON_HOVER } from '../constants';
import { hasShownPart, partsInShownOrder } from '../utils';
import { AgentMessagePart } from './agent-message-part';
import { MessageActions } from './message-actions';
import { MessageTime } from './message-time';

export function AgentMessage({ message, isLast }: { message: AirportMessage; isLast: boolean }) {
  if (!hasShownPart(message)) return null;

  return (
    <Message align="start">
      <MessageContent>
        {partsInShownOrder(message).map(({ part, key }) => <AgentMessagePart key={key} part={part} isLast={isLast} />)}
        <MessageFooter className="h-6 gap-0.5">
          <MessageActions message={message} />
          <MessageTime message={message} className={SHOWN_ON_HOVER} />
        </MessageFooter>
      </MessageContent>
    </Message>
  );
}
