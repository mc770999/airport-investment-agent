import { useChat } from '@ai-sdk/react';
import { generateId } from 'ai/ui';
import { useEffect, useState } from 'react';
import type { AirportMessage } from '@/common/types/airport-message';
import { STREAM_THROTTLE_MS } from '../constants';
import { useSavedConversations } from './use-saved-conversations';

export function useAirportConversations() {
  const { conversations, save, remove } = useSavedConversations();
  const [conversationId, setConversationId] = useState(generateId);
  const chat = useChat<AirportMessage>({
    id: conversationId,
    messages: conversations.find(({ id }) => id === conversationId)?.messages ?? [],
    throttle: STREAM_THROTTLE_MS,
  });
  const { messages } = chat;

  useEffect(() => {
    if (messages.length > 0) save(conversationId, messages);
  }, [conversationId, messages, save]);

  const startNew = () => setConversationId(generateId());

  const removeConversation = (id: string) => {
    remove(id);
    if (id === conversationId) startNew();
  };

  return { chat, conversations, conversationId, openConversation: setConversationId, startNew, removeConversation };
}
