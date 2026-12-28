'use client';
import { API_KEY_NEEDED } from '@/common/data/ai-providers';
import {
  MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport,
} from '@/front/components/ui/message-scroller';
import { useAirportChat } from './chat';
import { ChatMessage } from './chat-message';
import { ApiKeyCard } from './api-key-card';

export function ChatMessages() {
  const { messages, status, error, regenerate } = useAirportChat();

  return (
    <MessageScrollerProvider autoScroll>
      <MessageScroller>
        <MessageScrollerViewport>
          <MessageScrollerContent aria-live="polite" className="py-4">
            {messages.map((message) => (
              <MessageScrollerItem key={message.id} messageId={message.id} scrollAnchor={message.role === 'user'}>
                <ChatMessage message={message} />
              </MessageScrollerItem>
            ))}
            {status === 'submitted' && <p role="status" className="text-muted-foreground">Thinking…</p>}
            {error?.message === API_KEY_NEEDED && <ApiKeyCard onSaved={() => void regenerate()} />}
            {error && error.message !== API_KEY_NEEDED && <p role="alert" className="text-destructive">{error.message}</p>}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
