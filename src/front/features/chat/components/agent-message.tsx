import type { AirportMessage } from '@/common/types/airport-message';
import { Message, MessageContent, MessageFooter } from '@/front/components/ui/message';
import { SHOWN_ON_HOVER } from '../constants';
import { useConversations } from '../hooks/use-conversations';
import { hasShownPart } from '../utils';
import { AgentMessagePart } from './agent-message-part';
import { MessageActions } from './message-actions';
import { MessageTime } from './message-time';
import { ThinkingMessage } from './thinking-message';

export function AgentMessage({ message, isLast }: { message: AirportMessage; isLast: boolean }) {
  const { answering } = useConversations();
  if (!hasShownPart(message)) return answering && <ThinkingMessage />;

  return (
    <Message align="start">
      <MessageContent>
        {message.parts.map((part, i) => <AgentMessagePart key={i} part={part} isLast={isLast} />)}
        <MessageFooter className="h-6 gap-0.5">
          <MessageActions message={message} />
          <MessageTime message={message} className={SHOWN_ON_HOVER} />
        </MessageFooter>
      </MessageContent>
    </Message>
  );
}
