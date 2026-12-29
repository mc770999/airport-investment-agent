import { z } from 'zod';
import messages from '@/common/messages/en.json';
import { congestionMeasureSchema, measureValueSchema } from './congestion-schema';

const { input } = messages.tools.setVeryFullLimit;

export const veryFullPercentSchema = z.number().int();

export const chosenVeryFullLimitSchema = z.object({ percent: veryFullPercentSchema.optional().describe(input.percent) });

export const veryFullSettingsSchema = z.object({ ourPercent: z.number(), minPercent: z.number(), maxPercent: z.number() });

const placeSchema = z.object({ code: z.string(), city: z.string().optional() });
const rangeSchema = z.object({ low: z.number(), high: z.number() });

export const largeRouteSchema = placeSchema.extend({ passengers: z.number(), seatsFilled: z.number() });

export const estimatedRouteSchema = largeRouteSchema.extend({ turnedAway: rangeSchema, fullMonths: z.number(), months: z.number(), isMostlyFull: z.boolean() });

export const comparedToSchema = z.enum(['higher', 'lower', 'same']);

export const delayMeasureSchema = congestionMeasureSchema.extract(['lateFlights', 'waiting', 'airTrafficDelay']);

export const delayClueSchema = z.object({ measure: delayMeasureSchema, value: measureValueSchema, median: z.number().optional(), comparedTo: comparedToSchema.optional() });

export const nearbyAirportSchema = z.object({ code: z.string(), city: z.string(), miles: z.number(), passengers: z.number(), seatsFilled: z.number() });

export const unmetDemandSchema = z.object({
  airport: z.object({ code: z.string(), city: z.string() }),
  firstMonth: z.string(), newestMonth: z.string(), months: z.number(), monthsInPeriod: z.number(),
  passengers: z.number(), seats: z.number(), seatsFilled: z.number(),
  fullestMonth: z.object({ month: z.string(), seatsFilled: z.number() }),
  fullestRoutes: z.array(largeRouteSchema),
  veryFull: z.object({ percent: z.number(), ourPercent: z.number(), share: z.number(), ourShare: z.number(), usesOurs: z.boolean() }),
  estimate: z.object({ passengers: rangeSchema, share: rangeSchema }),
  comparison: z.object({ airports: z.number(), share: rangeSchema.optional(), comparedTo: comparedToSchema.optional() }),
  topRoutes: z.array(estimatedRouteSchema),
  delays: z.object({
    measures: z.array(delayClueSchema), firstMonth: z.string(), newestMonth: z.string(), coveragePercent: z.number().optional(), isCoverageLow: z.boolean(),
  }).optional(),
  closure: z.object({ from: z.string(), until: z.string(), sources: z.array(z.string()) }).optional(),
  nearby: z.array(nearbyAirportSchema).optional(),
  rules: z.object({
    minMonthlyFlights: z.number(), lowSpreadPercent: z.number(), highSpreadPercent: z.number(), maxFilledPercent: z.number(),
    largeRoutePassengers: z.number(), largeAirportPassengers: z.number(), nearbyMiles: z.number(), nearbyPassengers: z.number(), sameBelowPercent: z.number(),
  }),
});
