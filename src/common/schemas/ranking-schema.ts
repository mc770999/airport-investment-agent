import { z } from 'zod';
import type { FACTS } from '../data/scoring-facts';
import { regionSchema } from './region-schema';
import { scoringRuleSchema } from './scoring-rule-schema';
import { weightsSchema } from './weights-schema';

const airportSchema = z.object({ code: z.string(), city: z.string(), gates: z.number() });
const yearTotalSchema = z.object({ passengers: z.number(), seats: z.number() });
const figuresSchema = z.object({ passengersPerGate: z.number(), growth: z.number(), seatsFilled: z.number(), lastYear: z.number() });

const candidateSchema = airportSchema.extend({
  traffic: z.object({ firstYear: yearTotalSchema, yearBefore: yearTotalSchema, thisYear: yearTotalSchema }),
  figures: figuresSchema, points: figuresSchema, score: z.number(), scoreWithOurWeights: z.number(), scoreWithMoreGates: z.number().optional(),
});

export const rankingSchema = z.object({
  region: regionSchema, candidates: z.array(candidateSchema), leaders: z.array(candidateSchema), incomplete: z.array(airportSchema),
  weights: weightsSchema, ourWeights: weightsSchema, usesOurWeights: z.boolean(), bestWithOurWeights: candidateSchema.optional(), rules: z.array(scoringRuleSchema),
  firstMonth: z.string(), newestMonth: z.string(), comparedYears: z.number(), closeBelowPoints: z.number(), extraGates: z.number(),
});

export type Fact = (typeof FACTS)[number];
export type Airport = z.infer<typeof airportSchema>;
export type YearTotal = z.infer<typeof yearTotalSchema>;
export type Figures = z.infer<typeof figuresSchema>;
export type Candidate = z.infer<typeof candidateSchema>;
export type Ranking = z.infer<typeof rankingSchema>;
