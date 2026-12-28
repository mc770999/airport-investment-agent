import { createContext, useContext } from 'react';
import type { useAirportConversations } from './use-airport-conversations';

export const ConversationsContext = createContext<ReturnType<typeof useAirportConversations> | null>(null);

export function useConversations() {
  const conversations = useContext(ConversationsContext);
  if (!conversations) throw new Error('Chat parts must be inside <Chat>');
  return conversations;
}
