import type { InferSelectViewModel } from 'drizzle-orm';
import type { z } from 'zod';
import type { compareCongestionSchema, longFlightShareSchema, rankCandidatesSchema, setCongestionWeightsSchema, setLongFlightRulesSchema } from './schemas';
import type { airportTraffic, q2Congestion, q3LongFlights } from './tables';

export type TrafficMonth = typeof airportTraffic.$inferSelect;
export type RankCandidatesInput = z.infer<typeof rankCandidatesSchema.input>;
export type LongFlightRoute = InferSelectViewModel<typeof q3LongFlights>;
export type LongFlightShareInput = z.infer<typeof longFlightShareSchema.input>;
export type SetLongFlightRulesInput = z.infer<typeof setLongFlightRulesSchema.input>;
export type CongestionRow = InferSelectViewModel<typeof q2Congestion>;
export type CompareCongestionInput = z.infer<typeof compareCongestionSchema.input>;
export type SetCongestionWeightsInput = z.infer<typeof setCongestionWeightsSchema.input>;
