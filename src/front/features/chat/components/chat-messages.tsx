'use client';
import { ArrowDownIcon, RotateCcwIcon } from 'lucide-react';
import { readFailure } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';
import { usePageFollowsChat } from '../hooks/use-page-follows-chat';
import { useConversations } from '../hooks/use-conversations';
import { ChatMessage } from './chat-message';

export function ChatMessages() {
  const { answerAgain, chat: { messages: conversation, status, error } } = useConversations();
  const failure = error && readFailure(error.message);
  const { atEnd, scrollToEnd } = usePageFollowsChat();

  return (
    <>
      <div role="log" className="flex flex-col gap-6 py-4">
        {conversation.map((message, i) => <ChatMessage key={message.id} message={message} isLast={i === conversation.length - 1} />)}
        {status === 'submitted' && <p role="status" className="text-muted-foreground">{messages.chat.thinking}</p>}
        {failure && (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <p className="text-destructive">{messages.errors[failure.code]}</p>
            {failure.canRetry && <Button variant="outline" className="rounded-full" onClick={answerAgain}><RotateCcwIcon />{messages.chat.actions.tryAgain}</Button>}
          </div>
        )}
      </div>
      {!atEnd && (
        <Button variant="secondary" size="icon" className="sticky bottom-28 z-1 -mt-8 self-center rounded-full border-border bg-background" aria-label={messages.chat.scrollToEnd} onClick={() => scrollToEnd('smooth')}><ArrowDownIcon /></Button>
      )}
    </>
  );
}
