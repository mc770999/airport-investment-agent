import { z } from 'zod';
import { airportSettings } from './config';
import type { PlaceNames } from './types';

export const refreshTablesInput = z.object({ secret: z.string(), tables: z.array(z.string().regex(/^[a-z_]{1,40}$/)).min(1).max(20) });

const airportName = z.string().trim().min(airportSettings.names.minCharacters).max(airportSettings.names.maxCharacters);
const NAME_HELP = 'The full city or airport name, or the three-letter code. Write short forms in full: Los Angeles, not LA.';

export const rankCandidatesInput = ({ regions }: Pick<PlaceNames, 'regions'>) => z
  .object({
    region: z.enum(regions).optional().describe('The region the user asks about.'),
    airports: z.array(airportName).min(1).max(airportSettings.ranking.maxNamedAirports).optional().describe(`Only when the user names airports. ${NAME_HELP}`),
    minPassengers: z.number().int().min(1).max(airportSettings.ranking.maxAskedMinPassengers).optional().describe('Only if the user states a minimum number of boarding passengers a year.'),
    rankBy: z.enum(['score', 'growth', 'seatsFilled', 'passengersPerGate', 'passengers']).optional().describe('Only if the user asks for another order than the score.'),
  })
  .refine(({ region, airports }) => Boolean(region) !== Boolean(airports), 'Give either region or airports, not both.');

export type RankCandidatesInput = z.infer<ReturnType<typeof rankCandidatesInput>>;

export const findAirportsInput = ({ regions, states }: PlaceNames) => z
  .object({
    region: z.enum(regions).optional().describe('A US region.'),
    state: z.enum(states).optional().describe('A US state, as its two-letter code.'),
    place: z.string().trim().min(airportSettings.names.minCharacters).max(airportSettings.names.maxCharacters).optional().describe('Anything else: the full name of a city, a country or an airport, or a three-letter airport code.'),
  })
  .refine((input) => Object.values(input).filter(Boolean).length === 1, 'Give exactly one of region, state or place.');

export type FindAirportsInput = z.infer<ReturnType<typeof findAirportsInput>>;

const year = () => {
  const thisYear = new Date().getFullYear();
  return z.number().int().min(thisYear - airportSettings.trafficLookup.maxYears + 1).max(thisYear);
};

export const lookUpTrafficInput = () => z
  .object({
    airports: z.array(airportName).min(1).max(airportSettings.trafficLookup.maxNamedAirports).describe(`The airports to look up. ${NAME_HELP}`),
    fromYear: year().optional().describe('The first calendar year. Leave out for all years we can show.'),
    toYear: year().optional().describe('The last calendar year. Leave out for the newest one.'),
  })
  .refine(({ fromYear = 0, toYear = Infinity }) => fromYear <= toYear, 'fromYear cannot be after toYear.');

export type LookUpTrafficInput = z.infer<ReturnType<typeof lookUpTrafficInput>>;

const apiCount = z.coerce.number().int().min(0).default(0);

export const trafficApiRows = z.array(
  z
    .object({ origin_airport_id: z.coerce.number().int(), reporting_month: z.string().regex(/^\d{4}-\d{2}-\d{2}/), total_departures: apiCount, total_passengers: apiCount, total_seats: apiCount, outbound_international_1: apiCount })
    .transform((row) => ({ airportId: row.origin_airport_id, month: row.reporting_month.slice(0, 10), departures: row.total_departures, passengers: row.total_passengers, seats: row.total_seats, internationalPassengers: row.outbound_international_1 })),
);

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
