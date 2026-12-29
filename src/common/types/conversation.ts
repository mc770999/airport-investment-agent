import type { z } from 'zod';
import type { visibilitySchema, conversationSummarySchema, openedConversationSchema } from '../schemas/conversation-schema';

export type Visibility = z.infer<typeof visibilitySchema>;
export type ConversationSummary = z.infer<typeof conversationSummarySchema>;
export type OpenedConversation = z.infer<typeof openedConversationSchema>;
