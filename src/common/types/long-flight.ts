import type { z } from 'zod';
import type { flightChoiceSchema, flightTypeSchema, longFlightCountSchema, longFlightRulesChangeSchema, longFlightRulesSchema, longFlightSettingsSchema, longFlightsSchema } from '../schemas/long-flight-schema';

export type FlightType = z.infer<typeof flightTypeSchema>;
export type FlightChoice = z.infer<typeof flightChoiceSchema>;
export type LongFlightRules = z.infer<typeof longFlightRulesSchema>;
export type LongFlightRulesChange = z.infer<typeof longFlightRulesChangeSchema>;
export type LongFlightSettings = z.infer<typeof longFlightSettingsSchema>;
export type LongFlightCount = z.infer<typeof longFlightCountSchema>;
export type LongFlights = z.infer<typeof longFlightsSchema>;
