import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useConversations } from './use-conversations';
import { conversationPath } from '../utils';

const addressShows = (id: string) => new URLSearchParams(window.location.search).get('c') === id;

export function useConversationUrl() {
  const { chat, conversationId, openConversation, startNew, shownId } = useConversations();
  const urlId = useSearchParams().get('c');
  const hasMessages = chat.messages.length > 0;

  useEffect(() => {
    const lastShownId = shownId.current;

    if (urlId) {
      shownId.current = urlId;
      if (urlId !== lastShownId && urlId !== conversationId) void openConversation(urlId);
      return;
    }
    if (!hasMessages) {
      shownId.current = null;
      return;
    }
    if (addressShows(conversationId)) return;

    const wentBack = lastShownId === conversationId;
    shownId.current = wentBack ? null : conversationId;
    if (wentBack) startNew();
    else window.history.pushState(null, '', conversationPath(conversationId));
  }, [urlId, conversationId, hasMessages, openConversation, startNew, shownId]);

  return { opening: urlId !== null && urlId !== conversationId };
}
