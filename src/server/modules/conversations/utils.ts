import { isStaticToolUIPart, isToolUIPart } from 'ai';
import { asksForKey } from '@/common/lib/key-box';
import type { AirportMessage, MessageAction, MessageView } from '@/common/types/airport-message';
import { conversationSettings } from './config';

type Part = AirportMessage['parts'][number];
type SavedMessage = AirportMessage & { createdAt: Date };

const isAnswerPart = ({ type }: Part) => type === 'text' || type.startsWith('tool-');
const isUnfinishedTool = (part: Part) => isToolUIPart(part) && !part.state.startsWith('output-');

export const usesTools = ({ parts }: AirportMessage) => parts.some(isToolUIPart);

export const storedNames = ({ parts }: AirportMessage) =>
  parts.flatMap((part) => (isStaticToolUIPart(part) && part.state === 'output-available' && part.output.ok && part.output.data.kind === 'file' ? [part.output.data.storedName] : []));

export const withoutUnfinishedTools = <T extends AirportMessage>(message: T): T => ({ ...message, parts: message.parts.filter((part) => !isUnfinishedTool(part)) });

export const hasContent = ({ parts }: AirportMessage) => parts.some((part) => isAnswerPart(part) || part.type === 'data-apiKey');

export const hasAnswer = ({ parts }: AirportMessage) => parts.some(isAnswerPart);

export const finishedMessages = <T extends AirportMessage>(messages: T[]) => messages.map(withoutUnfinishedTools).filter(hasContent);

export const titleOf = (question: string) => question.slice(0, conversationSettings.title.maxCharacters);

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
