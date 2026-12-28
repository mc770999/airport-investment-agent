import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useConversations } from '../components/chat';
import { conversationPath } from '../utils';

export function useConversationUrl() {
  const { chat, loaded, conversationId, openConversation, startNew } = useConversations();
  const router = useRouter();
  const urlId = useSearchParams().get('c');
  const lastUrlId = useRef<string | null>(null);
  const hasMessages = chat.messages.length > 0;

  useEffect(() => {
    if (!loaded) return;
    const previousUrlId = lastUrlId.current;
    lastUrlId.current = urlId;

    if (urlId) {
      if (urlId !== previousUrlId) openConversation(urlId);
      return;
    }
    if (!hasMessages) return;

    const wentBackToEmptyChat = previousUrlId === conversationId;
    if (wentBackToEmptyChat) startNew();
    else router.replace(conversationPath(conversationId));
  }, [loaded, urlId, conversationId, hasMessages, openConversation, startNew, router]);

  return { opening: urlId !== null && (!loaded || urlId !== conversationId) };
}
