'use client';
import { useState } from 'react';
import { useConversations } from '../components/chat';
import { useConversationUrl } from './use-conversation-url';

export function useChatScreen() {
  const { chat, conversationId } = useConversations();
  const { opening } = useConversationUrl();
  const [startedHere, setStartedHere] = useState<string | null>(null);

  const askingFirstQuestion = chat.status === 'submitted' && chat.messages.length === 1;
  if (askingFirstQuestion && startedHere !== conversationId) setStartedHere(conversationId);

  const inConversation = opening || chat.messages.length > 0;
  return { inConversation, animated: !inConversation || startedHere === conversationId };
}
