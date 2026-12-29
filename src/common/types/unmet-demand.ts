import type { z } from 'zod';
import type { comparedToSchema, delayClueSchema, estimatedRouteSchema, largeRouteSchema, nearbyAirportSchema, unmetDemandSchema, veryFullSettingsSchema } from '../schemas/unmet-demand-schema';

export type VeryFullSettings = z.infer<typeof veryFullSettingsSchema>;
export type LargeRoute = z.infer<typeof largeRouteSchema>;
export type EstimatedRoute = z.infer<typeof estimatedRouteSchema>;
export type ComparedTo = z.infer<typeof comparedToSchema>;
export type DelayClue = z.infer<typeof delayClueSchema>;
export type NearbyAirport = z.infer<typeof nearbyAirportSchema>;
export type UnmetDemand = z.infer<typeof unmetDemandSchema>;
