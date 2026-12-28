import { hideApiKeys } from '@/common/data/ai-providers';
import type { AirportMessage } from '@/common/types/airport-message';

const HIDDEN_KEY_NOTE = '[Note from the app: the user added an API key in a private box here. You cannot see the key or the box, because secrets are never shared with you. Do not ask for the key.]';

type Part = AirportMessage['parts'][number];

const isKeyPart = (part: Part) => part.type === 'data-apiKey';
const isSavedKeyPart = (part: Part) => part.type === 'data-apiKey' && part.data.status === 'saved';

export const hideKeysInText = (messages: AirportMessage[]): AirportMessage[] => JSON.parse(hideApiKeys(JSON.stringify(messages)));

export function describeHiddenParts(messages: AirportMessage[]): AirportMessage[] {
  const visible: AirportMessage[] = [];

  for (const message of messages) {
    const lastQuestion = visible.findLastIndex(({ role }) => role === 'user');
    if (message.parts.some(isSavedKeyPart) && lastQuestion >= 0) {
      const question = visible[lastQuestion];
      visible[lastQuestion] = { ...question, parts: [...question.parts, { type: 'text', text: HIDDEN_KEY_NOTE }] };
    }

    const parts = message.parts.filter((part) => !isKeyPart(part));
    if (parts.length > 0) visible.push({ ...message, parts });
  }

  return visible;
}
