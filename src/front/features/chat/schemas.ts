import { z } from 'zod';
import type { AirportMessage } from '@/common/types/airport-message';

const savedMessage = z.custom<AirportMessage>(
  (value) => z.object({ id: z.string(), role: z.string(), parts: z.array(z.object({ type: z.string() })) }).safeParse(value).success,
);

export const savedConversations = z.array(z.object({ id: z.string(), title: z.string(), messages: z.array(savedMessage) }));
