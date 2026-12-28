import { fillText } from '@/common/lib/fill-text';
import { asksForKey } from '@/common/lib/key-box';
import texts from '@/common/messages/en.json';
import type { AirportMessage, MessageAction, MessageView } from '@/common/types/airport-message';

type SavedMessage = AirportMessage & { createdAt: Date };

const DAY_MS = 24 * 60 * 60 * 1000;

const dayNumber = (date: Date, timeZone: string) => Date.parse(date.toLocaleDateString('en-CA', { timeZone })) / DAY_MS;

export function shortTime(sentAt: Date, timeZone: string, now = new Date()) {
  const daysAgo = dayNumber(now, timeZone) - dayNumber(sentAt, timeZone);
  if (daysAgo > 0) return new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' }).format(-daysAgo, 'day');
  return fillText(texts.chat.today, { time: sentAt.toLocaleTimeString('en-US', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) });
}

export function presentMessages(messages: SavedMessage[], { isOwner, timeZone }: { isOwner: boolean; timeZone: string }): AirportMessage[] {
  const lastQuestion = messages.findLast(({ role }) => role === 'user');
  const lastMessage = messages.at(-1);

  const actionsOf = (message: SavedMessage): MessageAction[] => {
    const actions: MessageAction[] = message.parts.some(({ type }) => type === 'text') ? ['copy'] : [];
    if (isOwner && message === lastQuestion) actions.push('edit');
    if (isOwner && message === lastMessage && !message.parts.some(asksForKey)) actions.push('retry');
    return actions;
  };

  return messages.map((message) => {
    const metadata: MessageView = { time: shortTime(message.createdAt, timeZone), actions: actionsOf(message) };
    return { id: message.id, role: message.role, parts: message.parts, metadata };
  });
}
