import { z } from 'zod';
import { scoringRuleSchema } from './scoring-rule-schema';
import { unmetDemandSchema } from './unmet-demand-schema';

export const methodSettingsSchema = z.object({
  monthsInPeriod: z.number(),
  trafficRereadMonths: z.number(),
  expansion: z.object({ comparedYears: z.number(), closeBelowPoints: z.number(), fewGates: z.number(), extraGates: z.number() }),
  congestion: z.object({
    rules: z.array(scoringRuleSchema), closeBelowPoints: z.number(), sameBelowPercent: z.number(), minRunwayFeet: z.number(),
    warnBelowPercent: z.number(), quietPercentile: z.number(),
  }),
  longFlight: z.object({ comparedMiles: z.number(), namedDestinations: z.number() }),
  unmetDemand: unmetDemandSchema.shape.rules.extend({ shownRoutes: z.number() }),
  closures: z.array(z.object({ airport: z.string(), from: z.string(), until: z.string(), sources: z.array(z.string()) })),
});

const periodSchema = z.object({ firstMonth: z.string(), newestMonth: z.string() });

export const dataPeriodsSchema = z.object({ traffic: periodSchema, routes: periodSchema, delays: periodSchema });
