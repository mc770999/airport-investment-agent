import { z } from 'zod';
import messages from '@/common/messages/en.json';

const { airport } = messages.tools.longFlightShare.input;
const { minMiles, minHours, flights, oneDistance } = messages.tools.setLongFlightRules.input;

export const flightTypeSchema = z.enum(['passenger', 'cargo', 'without_seats']);
export const flightChoiceSchema = z.enum(['passenger', 'cargo', 'all']);

export const airportCodeSchema = z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).describe(airport);

export const longFlightRulesSchema = z.object({ minMiles: z.number(), flights: flightChoiceSchema });

export const chosenLongFlightRulesSchema = z
  .object({
    minMiles: z.number().positive().optional().describe(minMiles), minHours: z.number().positive().optional().describe(minHours),
    flights: flightChoiceSchema.optional().describe(flights),
  })
  .refine((chosen) => chosen.minMiles === undefined || chosen.minHours === undefined, oneDistance);

export const longFlightRulesChangeSchema = z.object({ rules: longFlightRulesSchema, fromHours: z.number().optional(), milesPerHour: z.number() });

export const longFlightSettingsSchema = z.object({ ourRules: longFlightRulesSchema, minMiles: z.number(), maxMiles: z.number(), milesPerHour: z.number() });

export const longFlightCountSchema = z.object({ flights: flightChoiceSchema, total: z.number(), long: z.number(), percent: z.number().optional() });

export const destinationSchema = z.object({ code: z.string(), city: z.string().optional(), miles: z.number(), flights: z.number() });

export const longFlightsSchema = z.object({
  airport: z.object({ code: z.string(), city: z.string() }),
  rules: longFlightRulesSchema, ourRules: longFlightRulesSchema, usesOurRules: z.boolean(), milesPerHour: z.number(),
  firstMonth: z.string(), newestMonth: z.string(),
  counts: z.array(longFlightCountSchema), answer: longFlightCountSchema, ourAnswer: longFlightCountSchema,
  otherLimit: z.object({ minMiles: z.number(), count: longFlightCountSchema }),
  destinations: z.array(destinationSchema), withoutSeatsFlights: z.number(), unknownDistanceFlights: z.number(),
});
