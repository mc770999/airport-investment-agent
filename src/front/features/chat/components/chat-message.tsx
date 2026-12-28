'use client';
import { isStaticToolUIPart } from 'ai';
import { useState } from 'react';
import type { AirportMessage } from '@/common/types/airport-message';
import { Message, MessageContent } from '@/front/components/ui/message';
import { textOf } from '../utils';
import { ApiKeyMessage } from './api-key-message';
import { useConversations } from '../hooks/use-conversations';
import { MessageActions } from './message-actions';
import { QuestionEditor } from './question-editor';
import { TextMessage } from './text-message';
import { ToolMessage } from './tool-message';

export function ChatMessage({ message }: { message: AirportMessage }) {
  const { editQuestion, chat: { status } } = useConversations();
  const [editing, setEditing] = useState(false);
  const fromUser = message.role === 'user';
  const answering = status === 'submitted' || status === 'streaming';

  const sendEdited = (question: string) => {
    setEditing(false);
    editQuestion(message.id, question);
  };

  if (editing && !answering) return <QuestionEditor question={textOf(message)} onSend={sendEdited} onCancel={() => setEditing(false)} />;

  return (
    <Message align={fromUser ? 'end' : 'start'}>
      <MessageContent>
        {message.parts.map((part, i) => {
          if (part.type === 'text') return <TextMessage key={i} text={part.text} fromUser={fromUser} />;
          if (part.type === 'data-apiKey') return <ApiKeyMessage key={i} data={part.data} />;
          if (isStaticToolUIPart(part)) return <ToolMessage key={i} part={part} />;
          return null;
        })}
        <MessageActions message={message} onEdit={() => setEditing(true)} />
      </MessageContent>
    </Message>
  );
}
