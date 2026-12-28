import type { AirportMessage } from '@/common/types/airport-message';

export type Conversation = { id: string; title: string; messages: AirportMessage[] };
