import messages from '@/common/messages/en.json';
import { Message, MessageContent, MessageFooter } from '@/front/components/ui/message';
import { StatusText } from './status-text';

export function ThinkingMessage() {
  return (
    <Message align="start">
      <MessageContent className="tail-start max-w-[92%]">
        <StatusText text={messages.chat.thinking} />
        <MessageFooter className="h-8" />
      </MessageContent>
    </Message>
  );
}
