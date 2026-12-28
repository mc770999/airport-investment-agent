import type { z } from 'zod';
import type { rankCandidatesSchema } from './schemas';
import type { airportTraffic } from './tables';

export type TrafficMonth = typeof airportTraffic.$inferSelect;
export type RankCandidatesInput = z.infer<typeof rankCandidatesSchema.input>;
