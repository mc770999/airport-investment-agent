import type { InferSelectViewModel } from 'drizzle-orm';
import type { z } from 'zod';
import type { compareCongestionSchema, longFlightShareSchema, rankCandidatesSchema, setCongestionWeightsSchema, setLongFlightRulesSchema, setVeryFullLimitSchema, unmetDemandActionSchema } from './schemas';
import type { airportTraffic, airportCongestion, routeAnnualTotals, routeMonthlyPassengers } from './tables';

export type TrafficMonth = typeof airportTraffic.$inferSelect;
export type RankCandidatesInput = z.infer<typeof rankCandidatesSchema.input>;
export type LongFlightRoute = InferSelectViewModel<typeof routeAnnualTotals>;
export type LongFlightShareInput = z.infer<typeof longFlightShareSchema.input>;
export type SetLongFlightRulesInput = z.infer<typeof setLongFlightRulesSchema.input>;
export type CongestionRow = InferSelectViewModel<typeof airportCongestion>;
export type CompareCongestionInput = z.infer<typeof compareCongestionSchema.input>;
export type SetCongestionWeightsInput = z.infer<typeof setCongestionWeightsSchema.input>;
export type RouteMonth = InferSelectViewModel<typeof routeMonthlyPassengers>;
export type AirportTotal = { code: string; passengers: number; seats: number };
export type FillLevel = AirportTotal;
export type AirportPlace = { code: string; city: string; latitude: number | null; longitude: number | null };
export type SetVeryFullLimitInput = z.infer<typeof setVeryFullLimitSchema.input>;
export type UnmetDemandInput = z.infer<typeof unmetDemandActionSchema.input>;
