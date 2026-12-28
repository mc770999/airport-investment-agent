import type { AirportMessage } from '@/common/types/airport-message';

type Part = AirportMessage['parts'][number];

const isKeyPart = (part: Part) => part.type === 'data-apiKey';
const keepParts = (messages: AirportMessage[], keep: (part: Part) => boolean) =>
  messages.map((message) => (message.parts.every(keep) ? message : { ...message, parts: message.parts.filter(keep) })).filter(({ parts }) => parts.length > 0);

export const asksForKey = (part: Part) => part.type === 'data-apiKey' && part.data.status === 'needed';

export const withoutKeyRequest = (messages: AirportMessage[]) => keepParts(messages, (part) => !asksForKey(part));
export const withoutKeyBox = (messages: AirportMessage[]) => keepParts(messages, (part) => !isKeyPart(part));
export const onlyKeyBox = (messages: AirportMessage[]) => keepParts(messages, isKeyPart);

export const withSavedKey = (messages: AirportMessage[], providerName: string) =>
  messages.map((message) => {
    if (!message.parts.some(asksForKey)) return message;
    return { ...message, parts: message.parts.map((part) => (asksForKey(part) ? { type: 'data-apiKey' as const, data: { status: 'saved' as const, providerName } } : part)) };
  });
