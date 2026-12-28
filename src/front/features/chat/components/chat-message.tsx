import type { AirportMessage } from '@/common/types/airport-message';
import { Message, MessageContent } from '@/front/components/ui/message';
import { ApiKeyMessage } from './api-key-message';
import { TextMessage } from './text-message';

export function ChatMessage({ message }: { message: AirportMessage }) {
  const fromUser = message.role === 'user';

  return (
    <Message align={fromUser ? 'end' : 'start'}>
      <MessageContent>
        {message.parts.map((part, i) => {
          if (part.type === 'text') return <TextMessage key={i} text={part.text} fromUser={fromUser} />;
          if (part.type === 'data-apiKey') return <ApiKeyMessage key={i} data={part.data} />;
          return null;
        })}
      </MessageContent>
    </Message>
  );
}
