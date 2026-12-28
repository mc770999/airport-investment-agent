'use client';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { siteSettings } from '@/common/data/config';
import { useConversations } from './use-conversations';
import { useConversationUrl } from './use-conversation-url';

export function useChatScreen() {
  const { chat, conversationId, isOwner, failure } = useConversations();
  const { opening } = useConversationUrl();
  const onHome = usePathname() === siteSettings.home.path;
  const [startedHere, setStartedHere] = useState<string | null>(null);

  const askingFirstQuestion = chat.status === 'submitted' && chat.messages.length === 1;
  if (askingFirstQuestion && startedHere !== conversationId) setStartedHere(conversationId);

  const inConversation = opening || Boolean(failure) || chat.messages.length > 0;
  const showsHome = onHome && !inConversation;
  return { showsHome, showsEmptyChat: !onHome && !inConversation, animated: !inConversation || startedHere === conversationId, canAsk: opening || isOwner };
}
