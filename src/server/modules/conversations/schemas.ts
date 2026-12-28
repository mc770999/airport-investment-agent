import { z } from 'zod';
import { VISIBILITIES } from '@/common/types/conversation';
import { conversationSettings } from './config';

function isTimeZone(timeZone: string) {
  try {
    return Boolean(new Intl.DateTimeFormat('en-US', { timeZone }));
  } catch {
    return false;
  }
}

export const conversationId = z.uuid();
export const openInput = z.object({ id: z.string(), timeZone: z.string().max(conversationSettings.timeZone.maxCharacters).refine(isTimeZone).catch('UTC') });
export const visibilityInput = z.object({ id: conversationId, visibility: z.enum(VISIBILITIES) });
