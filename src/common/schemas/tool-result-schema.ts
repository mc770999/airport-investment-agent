import { z } from 'zod';
import { rememberedCongestionWeightsSchema } from './congestion-schema';
import { longFlightRulesSchema } from './long-flight-schema';
import { weightsSchema } from './weights-schema';

export const tableResultSchema = z.object({
  kind: z.literal('table'),
  title: z.string(),
  summary: z.string(),
  rowLabel: z.string().optional(),
  columns: z.array(z.object({ label: z.string(), numeric: z.boolean() })),
  rows: z.array(z.object({ name: z.string(), tag: z.object({ label: z.string(), tone: z.enum(['good', 'neutral', 'weak']) }).optional(), cells: z.array(z.string()), reasons: z.array(z.string()) })),
  notes: z.array(z.object({ title: z.string(), items: z.array(z.string()) })),
});

export const fileResultSchema = z.object({ kind: z.literal('file'), messageId: z.string(), storedName: z.string(), name: z.string(), details: z.string() });

export const choicesResultSchema = z.object({ kind: z.literal('choices'), title: z.string(), choices: z.array(z.string()), openChoice: z.string().optional() });

export const weightsResultSchema = z.object({
  kind: z.literal('weights'),
  weights: weightsSchema,
  text: z.string(),
});

export const longFlightRulesResultSchema = z.object({
  kind: z.literal('longFlightRules'),
  rules: longFlightRulesSchema,
  text: z.string(),
});

export const veryFullLimitResultSchema = z.object({
  kind: z.literal('veryFullLimit'),
  percent: z.number(),
  text: z.string(),
});

export const congestionWeightsResultSchema = rememberedCongestionWeightsSchema.extend({
  kind: z.literal('congestionWeights'),
  text: z.string(),
});
