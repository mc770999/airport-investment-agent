import { z } from 'zod';
import { conversationSummarySchema, openedConversationSchema, visibilitySchema } from '@/common/schemas/conversation-schema';
import { storedFileSchema } from '@/common/schemas/file-schema';

const conversationId = z.uuid();

export const listConversationsSchema = { input: z.void(), output: z.array(conversationSummarySchema) };
export const openConversationSchema = { input: z.object({ id: conversationId }), output: openedConversationSchema };
export const openFileSchema = { input: storedFileSchema.extend({ id: conversationId }), output: z.url() };
export const changeVisibilitySchema = { input: z.object({ id: conversationId, visibility: visibilitySchema }), output: visibilitySchema };
export const deleteConversationSchema = { input: conversationId, output: z.void() };
