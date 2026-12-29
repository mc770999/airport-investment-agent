import { z } from 'zod';
import { scoringRuleSchema } from './scoring-rule-schema';
import { weightsSchema } from './weights-schema';

export const airportSchema = z.object({ code: z.string(), city: z.string(), gates: z.number() });
export const yearTotalSchema = z.object({ passengers: z.number(), seats: z.number() });
export const figuresSchema = z.object({ passengersPerGate: z.number(), growth: z.number(), seatsFilled: z.number(), lastYear: z.number() });

export const candidateSchema = airportSchema.extend({
  traffic: z.object({ firstYear: yearTotalSchema, yearBefore: yearTotalSchema, thisYear: yearTotalSchema }),
  figures: figuresSchema, points: figuresSchema, score: z.number(), scoreWithOurWeights: z.number(), scoreWithMoreGates: z.number().optional(),
});

export const rankingSchema = z.object({
  region: z.string(), candidates: z.array(candidateSchema), leaders: z.array(candidateSchema), incomplete: z.array(airportSchema),
  weights: weightsSchema, ourWeights: weightsSchema, usesOurWeights: z.boolean(), bestWithOurWeights: candidateSchema.optional(), rules: z.array(scoringRuleSchema),
  firstMonth: z.string(), newestMonth: z.string(), comparedYears: z.number(), closeBelowPoints: z.number(), extraGates: z.number(),
});
