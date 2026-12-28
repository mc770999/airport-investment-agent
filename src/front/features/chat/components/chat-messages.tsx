'use client';
import { readFailure } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import {
  MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport,
} from '@/front/components/ui/message-scroller';
import { useAirportChat } from './chat';
import { ChatMessage } from './chat-message';

export function ChatMessages() {
  const { messages: conversation, status, error } = useAirportChat();

  return (
    <MessageScrollerProvider autoScroll>
      <MessageScroller>
        <MessageScrollerViewport>
          <MessageScrollerContent aria-live="polite" className="py-4">
            {conversation.map((message) => (
              <MessageScrollerItem key={message.id} messageId={message.id} scrollAnchor={message.role === 'user'}>
                <ChatMessage message={message} />
              </MessageScrollerItem>
            ))}
            {status === 'submitted' && <p role="status" className="text-muted-foreground">{messages.chat.thinking}</p>}
            {error && <p role="alert" className="text-destructive">{messages.errors[readFailure(error.message).code]}</p>}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
