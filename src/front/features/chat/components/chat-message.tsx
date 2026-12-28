import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { AirportMessage } from '@/common/types/airport-message';
import { Bubble, BubbleContent } from '@/front/components/ui/bubble';
import { Message, MessageContent } from '@/front/components/ui/message';

export function ChatMessage({ message }: { message: AirportMessage }) {
  const fromUser = message.role === 'user';

  return (
    <Message align={fromUser ? 'end' : 'start'}>
      <MessageContent>
        {message.parts.map((part, i) => part.type === 'text' && (
          <Bubble key={i} variant={fromUser ? 'default' : 'ghost'}>
            <BubbleContent className="text-base">
              {fromUser ? part.text : <div className="markdown"><Markdown remarkPlugins={[remarkGfm]}>{part.text}</Markdown></div>}
            </BubbleContent>
          </Bubble>
        ))}
      </MessageContent>
    </Message>
  );
}
