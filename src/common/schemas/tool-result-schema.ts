import { z } from 'zod';

const tableResultSchema = z.object({
  kind: z.literal('table'),
  title: z.string(),
  summary: z.string(),
  rowLabel: z.string().optional(),
  columns: z.array(z.object({ label: z.string(), numeric: z.boolean() })),
  rows: z.array(z.object({ name: z.string(), tag: z.object({ label: z.string(), tone: z.enum(['good', 'neutral', 'weak']) }).optional(), cells: z.array(z.string()), reasons: z.array(z.string()) })),
  notes: z.array(z.object({ title: z.string(), items: z.array(z.string()) })),
});

const choicesResultSchema = z.object({ kind: z.literal('choices'), title: z.string(), choices: z.array(z.string()), openChoice: z.string().optional() });

const weightsResultSchema = z.object({
  kind: z.literal('weights'),
  weights: z.object({ passengersPerGate: z.number(), growth: z.number(), seatsFilled: z.number(), lastYear: z.number() }),
  text: z.string(),
});

export type TableResult = z.infer<typeof tableResultSchema>;
export type ChoicesResult = z.infer<typeof choicesResultSchema>;
export type WeightsResult = z.infer<typeof weightsResultSchema>;
