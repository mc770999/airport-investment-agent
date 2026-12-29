import { z } from 'zod';
import messages from '@/common/messages/en.json';
import { airportCodeSchema } from './long-flight-schema';

const { input } = messages.tools.compareCongestion;

export const congestionMeasureSchema = z.enum(['lateFlights', 'waiting', 'airTrafficDelay', 'takeoffsPerRunway']);

export const congestionQuestionSchema = z.object({
  firstAirport: airportCodeSchema.describe(input.firstAirport),
  secondAirport: airportCodeSchema.describe(input.secondAirport),
  measures: z.array(congestionMeasureSchema).min(1).optional().describe(input.measures),
});

export const measureValueSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('measured'), amount: z.number(), per: z.number(), value: z.number() }),
  z.object({ status: z.enum(['notMeasured', 'noData']) }),
]);

export const congestionVerdictSchema = z.enum(['first', 'second', 'same', 'unknown']);

export const congestionAirportSchema = z.object({
  code: z.string(), city: z.string(), monthsWithDelayData: z.number(), hasMissingMonths: z.boolean(),
  coveragePercent: z.number().optional(), isCoverageLow: z.boolean(),
});

export const measureComparisonSchema = z.object({ measure: congestionMeasureSchema, first: measureValueSchema, second: measureValueSchema, more: congestionVerdictSchema });

export const congestionSchema = z.object({
  first: congestionAirportSchema, second: congestionAirportSchema, measures: z.array(measureComparisonSchema),
  firstMonth: z.string(), newestMonth: z.string(), monthsInPeriod: z.number(), minRunwayFeet: z.number(), sameBelowPercent: z.number(),
});
