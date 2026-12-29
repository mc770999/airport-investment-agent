'use client';
import { useState } from 'react';
import type { AirportMessage } from '@/common/types/airport-message';
import { Bubble, BubbleContent } from '@/front/components/ui/bubble';
import { Message, MessageContent, MessageFooter } from '@/front/components/ui/message';
import { cn } from '@/front/lib/utils';
import { SHOWN_ON_HOVER } from '../constants';
import { useConversations } from '../hooks/use-conversations';
import { textOf } from '../utils';
import { MessageActions } from './message-actions';
import { MessageTime } from './message-time';
import { QuestionEditor } from './question-editor';

export function UserMessage({ message }: { message: AirportMessage }) {
  const { editQuestion, answering } = useConversations();
  const [editing, setEditing] = useState(false);
  const unanswered = message.metadata?.actions.includes('retry');

  const sendEdited = (question: string) => {
    setEditing(false);
    editQuestion(message.id, question);
  };

  if (editing && !answering) return <QuestionEditor question={textOf(message)} onSend={sendEdited} onCancel={() => setEditing(false)} />;

  return (
    <Message align="end">
      <MessageContent>
        <Bubble variant="default" className="tail-end"><BubbleContent className="rounded-2xl rounded-tr-none text-base">{textOf(message)}</BubbleContent></Bubble>
        <MessageFooter className="h-8 gap-0.5">
          <div className={cn('flex gap-0.5', !unanswered && SHOWN_ON_HOVER)}>
            <MessageActions message={message} onEdit={() => setEditing(true)} />
          </div>
          <MessageTime message={message} />
        </MessageFooter>
      </MessageContent>
    </Message>
  );
}
