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

const fileResultSchema = z.object({ kind: z.literal('file'), messageId: z.string(), storedName: z.string(), name: z.string(), details: z.string() });

export type TableResult = z.infer<typeof tableResultSchema>;
export type FileResult = z.infer<typeof fileResultSchema>;
export type ToolResult = TableResult | FileResult;
