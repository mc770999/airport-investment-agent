import type { AirportMessage } from './airport-message';

export const VISIBILITIES = ['private', 'shared'] as const;

export type Visibility = (typeof VISIBILITIES)[number];
export type ConversationSummary = { id: string; title: string; visibility: Visibility };
export type OpenedConversation = { messages: AirportMessage[]; isOwner: boolean };
