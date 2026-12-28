import type { ActionResult } from '@/common/errors/action-result';
import type { ToolResult } from '@/common/schemas/tool-result-schema';

export function shortVersion(result: ActionResult<ToolResult>) {
  if (!result.ok) return { failed: result.code };
  const { summary, rows, notes } = result.data;
  return { summary, rows: rows.map(({ name, tag, cells, reasons }) => [name, tag?.label, ...(reasons.length > 0 ? reasons : cells)].filter(Boolean).join('. ')), notes: notes.flatMap(({ items }) => items) };
}
