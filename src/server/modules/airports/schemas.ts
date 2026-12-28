import { z } from 'zod';
import { REGION_NAMES, US_STATES } from '@/common/data/regions';
import { airportSettings } from './config';

const airportName = z.string().trim().min(airportSettings.names.minCharacters).max(airportSettings.names.maxCharacters);
const NAME_HELP = 'The full city or airport name, or the three-letter code. Write short forms in full: Los Angeles, not LA.';

export const rankCandidatesInput = z
  .object({
    region: z.enum(REGION_NAMES).optional().describe('The region the user asks about.'),
    airports: z.array(airportName).min(1).max(airportSettings.ranking.maxNamedAirports).optional().describe(`Only when the user names airports. ${NAME_HELP}`),
    minPassengers: z.number().int().min(airportSettings.largeAirport.minPassengers).max(airportSettings.ranking.maxAskedMinPassengers).optional().describe('Only if the user states a minimum number of boarding passengers a year.'),
    rankBy: z.enum(['addedPassengers', 'growth']).optional().describe('Only if the user asks for an order. addedPassengers: most added passengers. growth: fastest growth.'),
  })
  .refine(({ region, airports }) => Boolean(region) !== Boolean(airports), 'Give either region or airports, not both.');

export type RankCandidatesInput = z.infer<typeof rankCandidatesInput>;

export const findAirportsInput = z
  .object({
    region: z.enum(REGION_NAMES).optional().describe('A US region.'),
    state: z.enum(US_STATES).optional().describe('A US state, as its two-letter code.'),
    place: z.string().trim().min(airportSettings.names.minCharacters).max(airportSettings.names.maxCharacters).optional().describe('Anything else: the full name of a city, a country or an airport, or a three-letter airport code.'),
  })
  .refine((input) => Object.values(input).filter(Boolean).length === 1, 'Give exactly one of region, state or place.');

export type FindAirportsInput = z.infer<typeof findAirportsInput>;

export const longHaulShareInput = z.object({
  airports: z.array(airportName).min(1).max(airportSettings.longHaul.maxNamedAirports).describe(`The airports the flights leave from. ${NAME_HELP}`),
  miles: z.number().int().min(airportSettings.longHaul.minAskedMiles).max(airportSettings.longHaul.maxAskedMiles).optional().describe('Only if the user says from how many miles a flight counts as long haul.'),
});

export type LongHaulShareInput = z.infer<typeof longHaulShareInput>;

export const compareCongestionInput = z.object({
  airports: z.array(airportName).min(1).max(airportSettings.congestion.maxNamedAirports).describe(`The airports to measure or compare. ${NAME_HELP}`),
});

export type CompareCongestionInput = z.infer<typeof compareCongestionInput>;

export const estimateUnmetDemandInput = z.object({ airport: airportName.describe(`One airport. ${NAME_HELP}`) });

export type EstimateUnmetDemandInput = z.infer<typeof estimateUnmetDemandInput>;
