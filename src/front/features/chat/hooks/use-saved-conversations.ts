import { useCallback, useEffect, useState } from 'react';
import type { AirportMessage } from '@/common/types/airport-message';
import { CONVERSATIONS_KEY } from '../constants';
import { savedConversations } from '../schemas';
import type { Conversation } from '../types';
import { firstQuestion, withConversation } from '../utils';

function readFromBrowser(): Conversation[] {
  try {
    return savedConversations.parse(JSON.parse(localStorage.getItem(CONVERSATIONS_KEY) ?? '[]'));
  } catch {
    return [];
  }
}

function writeToBrowser(conversations: Conversation[]) {
  try {
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
  } catch (error) {
    console.warn('This conversation could not be saved in the browser', error);
  }
}

export function useSavedConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setConversations(readFromBrowser());
    setLoaded(true);
  }, []);

  const change = useCallback((next: Conversation[]) => {
    writeToBrowser(next);
    setConversations(next);
  }, []);

  const save = useCallback(
    (id: string, messages: AirportMessage[]) => change(withConversation(readFromBrowser(), { id, title: firstQuestion(messages), messages })),
    [change],
  );

  const remove = useCallback((id: string) => change(readFromBrowser().filter((conversation) => conversation.id !== id)), [change]);

  return { conversations, loaded, save, remove };
}
