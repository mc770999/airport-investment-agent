import type { AirportMessage } from '@/common/types/airport-message';
import { HIDDEN_KEY_NOTE } from './constants';

type Part = AirportMessage['parts'][number];

const isKeyPart = (part: Part) => part.type === 'data-apiKey';
const isSavedKeyPart = (part: Part) => part.type === 'data-apiKey' && part.data.status === 'saved';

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
