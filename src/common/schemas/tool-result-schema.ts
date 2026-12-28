import { z } from 'zod';

const toolResultSchema = z.object({
  title: z.string(),
  summary: z.string(),
  rowLabel: z.string().optional(),
  columns: z.array(z.object({ label: z.string(), numeric: z.boolean() })),
  rows: z.array(z.object({ name: z.string(), tag: z.object({ label: z.string(), tone: z.enum(['good', 'neutral', 'weak']) }).optional(), cells: z.array(z.string()), reasons: z.array(z.string()) })),
  notes: z.array(z.object({ title: z.string(), items: z.array(z.string()) })),
});

export type ToolResult = z.infer<typeof toolResultSchema>;
