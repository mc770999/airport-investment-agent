import { CHAT_PATH } from '@/common/data/site-constants';
import type { AirportMessage } from '@/common/types/airport-message';
import { MAX_CONVERSATIONS } from './constants';
import type { Conversation } from './types';

export function firstQuestion(messages: AirportMessage[]) {
  return messages[0].parts.map((part) => (part.type === 'text' ? part.text : '')).join('');
}

export function withConversation(conversations: Conversation[], saved: Conversation) {
  const alreadyListed = conversations.some(({ id }) => id === saved.id);
  if (alreadyListed) return conversations.map((conversation) => (conversation.id === saved.id ? saved : conversation));
  return [saved, ...conversations].slice(0, MAX_CONVERSATIONS);
}

export const conversationPath = (id: string) => `${CHAT_PATH}?${new URLSearchParams({ c: id })}`;
