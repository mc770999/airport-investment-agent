import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { chatSettings } from '../config';
import { useConversations } from './use-conversations';

const distanceToEnd = () => document.documentElement.scrollHeight - window.innerHeight - window.scrollY;

export function usePageFollowsChat() {
  const { chat: { messages, status, error }, conversationId } = useConversations();
  const [atEnd, setAtEnd] = useState(true);
  const following = useRef(true);
  const lastSeen = useRef<string | undefined>(undefined);
  const lastQuestion = `${conversationId}:${messages.findLast(({ role }) => role === 'user')?.id}`;

  const scrollToEnd = useCallback((behavior: ScrollBehavior = 'instant') => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior });
  }, []);

  useEffect(() => {
    const update = () => {
      following.current = distanceToEnd() <= chatSettings.pageEnd.reachedWithinPx;
      setAtEnd(following.current);
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  useLayoutEffect(() => {
    if (lastSeen.current !== lastQuestion) following.current = true;
    lastSeen.current = lastQuestion;
    if (following.current) scrollToEnd();
  }, [messages, status, error, lastQuestion, scrollToEnd]);

  return { atEnd, scrollToEnd };
}
