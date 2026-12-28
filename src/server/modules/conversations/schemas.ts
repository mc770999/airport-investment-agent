import { z } from 'zod';
import { VISIBILITIES } from '@/common/types/conversation';
import { storedFileInput } from '../files/public';

export const conversationId = z.uuid();
export const openInput = z.object({ id: conversationId });
export const fileInput = storedFileInput.extend({ id: conversationId });
export const visibilityInput = z.object({ id: conversationId, visibility: z.enum(VISIBILITIES) });
