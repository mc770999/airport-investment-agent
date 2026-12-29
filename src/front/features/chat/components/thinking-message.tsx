import messages from '@/common/messages/en.json';
import { Message, MessageContent, MessageFooter } from '@/front/components/ui/message';
import { StatusText } from './status-text';

export function ThinkingMessage() {
  return (
    <Message align="start">
      <MessageContent>
        <StatusText text={messages.chat.thinking} />
        <MessageFooter className="h-6" />
      </MessageContent>
    </Message>
  );
}
