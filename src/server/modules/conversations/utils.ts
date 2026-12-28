import { asksForKey } from '@/common/lib/key-box';
import type { AirportMessage, MessageAction, MessageView } from '@/common/types/airport-message';

type SavedMessage = AirportMessage & { createdAt: Date };

export function presentMessages(messages: SavedMessage[], isOwner: boolean): AirportMessage[] {
  const lastQuestion = messages.findLast(({ role }) => role === 'user');
  const lastMessage = messages.at(-1);

  const actionsOf = (message: SavedMessage): MessageAction[] => {
    const actions: MessageAction[] = message.parts.some(({ type }) => type === 'text') ? ['copy'] : [];
    if (isOwner && message === lastQuestion) actions.push('edit');
    if (isOwner && message === lastMessage && !message.parts.some(asksForKey)) actions.push('retry');
    return actions;
  };

  return messages.map((message) => {
    const metadata: MessageView = { sentAt: message.createdAt.toISOString(), actions: actionsOf(message) };
    return { id: message.id, role: message.role, parts: message.parts, metadata };
  });
}
