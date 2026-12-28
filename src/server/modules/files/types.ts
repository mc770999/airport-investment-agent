import type { z } from 'zod';
import type { reportFileInput, tableFileInput } from './schemas';

export type MessageFolder = { conversationId: string; messageId: string };
export type TableFile = z.output<typeof tableFileInput>;
export type ReportFile = z.output<typeof reportFileInput>;
