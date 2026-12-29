import type { z } from 'zod';
import type { FACTS } from '../data/scoring-facts';
import type { airportSchema, candidateSchema, figuresSchema, rankingSchema, yearTotalSchema } from '../schemas/ranking-schema';

export type Fact = (typeof FACTS)[number];
export type Airport = z.infer<typeof airportSchema>;
export type YearTotal = z.infer<typeof yearTotalSchema>;
export type Figures = z.infer<typeof figuresSchema>;
export type Candidate = z.infer<typeof candidateSchema>;
export type Ranking = z.infer<typeof rankingSchema>;
