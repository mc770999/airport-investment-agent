import { z } from 'zod';
import messages from '@/common/messages/en.json';
import { isPossibleTotal } from '../lib/weights-total';
import { airportCodeSchema } from './long-flight-schema';
import { weight } from './weights-schema';

const { input } = messages.tools.compareCongestion;
const { input: weightsInput } = messages.tools.setCongestionWeights;

export const congestionMeasureSchema = z.enum(['lateFlights', 'waiting', 'airTrafficDelay', 'takeoffsPerRunway']);

export const congestionQuestionSchema = z.object({
  firstAirport: airportCodeSchema.describe(input.firstAirport),
  secondAirport: airportCodeSchema.describe(input.secondAirport),
  measures: z.array(congestionMeasureSchema).min(1).optional().describe(input.measures),
});

export const congestionWeightsSchema = z.object({ lateFlights: weight, waiting: weight, airTrafficDelay: weight, takeoffsPerRunway: weight });

export const rememberedCongestionWeightsSchema = z.object({ weights: congestionWeightsSchema, chosenByAi: z.boolean() });

export const chosenCongestionWeightsSchema = z
  .strictObject({
    lateFlights: weight.optional().describe(weightsInput.lateFlights), waiting: weight.optional().describe(weightsInput.waiting),
    airTrafficDelay: weight.optional().describe(weightsInput.airTrafficDelay), takeoffsPerRunway: weight.optional().describe(weightsInput.takeoffsPerRunway),
    weightsChosenByAi: z.boolean().optional().describe(weightsInput.weightsChosenByAi),
  })
  .refine((chosen) => isPossibleTotal(congestionMeasureSchema.options, chosen), weightsInput.weightsTotal)
  .refine((chosen) => !chosen.weightsChosenByAi || congestionMeasureSchema.options.every((measure) => chosen[measure] !== undefined), weightsInput.aiNeedsWeights);

export const measureValueSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('measured'), amount: z.number(), per: z.number(), value: z.number() }),
  z.object({ status: z.enum(['notMeasured', 'noData']) }),
]);

export const congestionVerdictSchema = z.enum(['first', 'second', 'same', 'unknown']);

export const congestionAirportSchema = z.object({
  code: z.string(), city: z.string(), monthsWithDelayData: z.number(), hasMissingMonths: z.boolean(),
  coveragePercent: z.number().optional(), isCoverageLow: z.boolean(),
});

export const measureComparisonSchema = z.object({
  measure: congestionMeasureSchema, first: measureValueSchema, second: measureValueSchema, more: congestionVerdictSchema,
  weight: z.number(), ourWeight: z.number(), scale: z.object({ from: z.number(), to: z.number() }), firstPoints: z.number().optional(), secondPoints: z.number().optional(),
});

const airportScoreSchema = z.object({ score: z.number(), scoreWithOurWeights: z.number() });

export const congestionScoreSchema = z.object({
  first: airportScoreSchema.optional(), second: airportScoreSchema.optional(), more: congestionVerdictSchema, moreWithOurWeights: congestionVerdictSchema,
  usesOurWeights: z.boolean(), chosenByAi: z.boolean(), zeroWeightsReplaced: z.boolean(), closeBelowPoints: z.number(),
});

export const congestionSchema = z.object({
  first: congestionAirportSchema, second: congestionAirportSchema, measures: z.array(measureComparisonSchema), score: congestionScoreSchema,
  firstMonth: z.string(), newestMonth: z.string(), monthsInPeriod: z.number(), minRunwayFeet: z.number(), sameBelowPercent: z.number(),
});
