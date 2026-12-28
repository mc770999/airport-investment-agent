import messages from '@/common/messages/en.json';
import { Message, MessageContent, MessageFooter } from '@/front/components/ui/message';
import { WaitingText } from './waiting-text';

export function ThinkingMessage() {
  return (
    <Message align="start">
      <MessageContent>
        <WaitingText text={messages.chat.thinking} />
        <MessageFooter className="h-6" />
      </MessageContent>
    </Message>
  );
}
