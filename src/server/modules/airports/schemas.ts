import { z } from 'zod';
import { REGION_NAMES, US_STATES } from '@/common/data/regions';

export const MIN_PASSENGERS = 250_000;

export const rankCandidatesInput = z
  .object({
    region: z.enum(REGION_NAMES).optional().describe('The region the user asks about.'),
    airports: z.array(z.string().trim().min(2).max(60)).min(1).max(10).optional().describe('Only when the user names airports: the full city or airport name, or the three-letter code. Write short forms in full: Los Angeles, not LA.'),
    minPassengers: z.number().int().min(MIN_PASSENGERS).max(100_000_000).optional().describe('Only if the user states a minimum number of boarding passengers a year.'),
    rankBy: z.enum(['addedPassengers', 'growth']).optional().describe('Only if the user asks for an order. addedPassengers: most added passengers. growth: fastest growth.'),
  })
  .refine(({ region, airports }) => Boolean(region) !== Boolean(airports), 'Give either region or airports, not both.');

export type RankCandidatesInput = z.infer<typeof rankCandidatesInput>;

export const findAirportsInput = z
  .object({
    region: z.enum(REGION_NAMES).optional().describe('A US region.'),
    state: z.enum(US_STATES).optional().describe('A US state, as its two-letter code.'),
    place: z.string().trim().min(2).max(60).optional().describe('Anything else: the full name of a city, a country or an airport, or a three-letter airport code.'),
  })
  .refine((input) => Object.values(input).filter(Boolean).length === 1, 'Give exactly one of region, state or place.');

export type FindAirportsInput = z.infer<typeof findAirportsInput>;
