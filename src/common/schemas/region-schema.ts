import { z } from 'zod';
import messages from '@/common/messages/en.json';
import { REGIONS } from '../data/regions';

export const regionSchema = z.enum(REGIONS).describe(messages.tools.rankCandidates.input.region);

export type Region = z.infer<typeof regionSchema>;
