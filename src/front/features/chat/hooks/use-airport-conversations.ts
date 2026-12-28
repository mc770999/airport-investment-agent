import { useChat } from '@ai-sdk/react';
import { generateId } from 'ai/ui';
import { useCallback, useEffect, useState } from 'react';
import { readFailure } from '@/common/errors/action-result';
import type { AirportMessage } from '@/common/types/airport-message';
import { STREAM_THROTTLE_MS } from '../constants';
import { withKeyRequest, withSavedKey } from '../utils';
import { useSavedConversations } from './use-saved-conversations';

export function useAirportConversations() {
  const { conversations, loaded, save, remove } = useSavedConversations();
  const [conversationId, setConversationId] = useState(generateId);
  const [exampleQuestion, setExampleQuestion] = useState<string | null>(null);
  const chat = useChat<AirportMessage>({
    id: conversationId,
    messages: conversations.find(({ id }) => id === conversationId)?.messages ?? [],
    throttle: STREAM_THROTTLE_MS,
    onError: ({ message }) => {
      if (readFailure(message).code !== 'API_KEY_NEEDED') return;
      chat.setMessages((current) => withKeyRequest(current, generateId()));
      chat.clearError();
    },
  });
  const { messages, sendMessage } = chat;

  useEffect(() => {
    if (messages.length > 0) save(conversationId, messages);
  }, [conversationId, messages, save]);

  useEffect(() => {
    if (!exampleQuestion) return;
    void sendMessage({ text: exampleQuestion });
    setExampleQuestion(null);
  }, [exampleQuestion, sendMessage]);

  const startNew = useCallback(() => setConversationId(generateId()), []);

  const askInNewConversation = (question: string) => {
    startNew();
    setExampleQuestion(question);
  };

  const answerWithKey = (providerName: string) => {
    chat.setMessages((current) => withSavedKey(current, providerName));
    void sendMessage();
  };

  const removeConversation = (id: string) => {
    remove(id);
    if (id === conversationId) startNew();
  };

  return { chat, conversations, loaded, conversationId, openConversation: setConversationId, startNew, askInNewConversation, answerWithKey, removeConversation };
}
