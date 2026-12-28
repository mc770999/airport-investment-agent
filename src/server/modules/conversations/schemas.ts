import { z } from 'zod';
import { VISIBILITIES } from '@/common/types/conversation';

export const conversationId = z.uuid();
export const openInput = z.object({ id: conversationId });
export const visibilityInput = z.object({ id: conversationId, visibility: z.enum(VISIBILITIES) });
