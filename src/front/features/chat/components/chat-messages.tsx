'use client';
import { readFailure } from '@/common/errors/action-result';
import { usePageFollowsChat } from '../hooks/use-page-follows-chat';
import { useConversations } from '../hooks/use-conversations';
import { waitsForAnswer } from '../utils';
import { ChatMessage } from './chat-message';
import { FailureMessage } from './failure-message';
import { ScrollToEndButton } from './scroll-to-end-button';
import { ThinkingMessage } from './thinking-message';

export function ChatMessages() {
  const { answerAgain, chat: { messages: conversation, status, error } } = useConversations();
  const failure = error && readFailure(error.message);
  const { atEnd, scrollToEnd } = usePageFollowsChat();

  return (
    <>
      <div role="log" className="flex flex-col gap-6 py-4">
        {conversation.map((message, i) => <ChatMessage key={message.id} message={message} isLast={i === conversation.length - 1} />)}
        {waitsForAnswer(conversation, status) && <ThinkingMessage />}
        {failure && <FailureMessage failure={failure} onRetry={answerAgain} />}
      </div>
      {!atEnd && <ScrollToEndButton onClick={() => scrollToEnd('smooth')} />}
    </>
  );
}
