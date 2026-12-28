import type { ActionResult } from '@/common/errors/action-result';
import type { ToolResult } from '@/common/schemas/tool-result-schema';

export function shortVersion(result: ActionResult<ToolResult>) {
  if (!result.ok) return { failed: result.code };
  const { summary, rows, notes } = result.data;
  return { summary, airports: rows.map(({ name, tag, reasons }) => [name, tag?.label, ...reasons].filter(Boolean).join('. ')), notes: notes.flatMap(({ items }) => items) };
}
