import { z } from 'zod';
import type { AirportMessage } from '../types/airport-message';

export const VISIBILITIES = ['private', 'shared'] as const;

export const visibilitySchema = z.enum(VISIBILITIES);
export const conversationSummarySchema = z.object({ id: z.uuid(), title: z.string(), visibility: visibilitySchema });

const isMessage = (value: unknown) => z.looseObject({ id: z.string(), role: z.enum(['user', 'assistant', 'system']), parts: z.array(z.looseObject({ type: z.string() })) }).safeParse(value).success;

export const openedConversationSchema = z.object({ messages: z.array(z.custom<AirportMessage>(isMessage)), isOwner: z.boolean() });

export type Visibility = z.infer<typeof visibilitySchema>;
export type ConversationSummary = z.infer<typeof conversationSummarySchema>;
export type OpenedConversation = z.infer<typeof openedConversationSchema>;
