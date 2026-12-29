import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import type { MessageFolder } from '@/common/types/file';
import type { TableResult } from '@/common/types/tool-result';

const FALLBACK_NAME = 'file';

export const folderPath = ({ conversationId, messageId }: MessageFolder) => `${conversationId}/${messageId}`;

export function fileName(name: string, type: string) {
  const plain = name.toLowerCase().replace(new RegExp(`\\.${type}$`), '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${plain || FALLBACK_NAME}.${type}`;
}

export const shownName = (storedName: string) => storedName.slice(storedName.indexOf('_') + 1);

export const sizeText = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

const PLAIN_NUMBER = /^[+-]?\d[\d,]*(\.\d+)?$/;
const cellValue = (cell: string) => (PLAIN_NUMBER.test(cell) ? Number(cell.replaceAll(',', '')) : cell);

const cellsOf = ({ rowLabel = messages.tools.airport, columns, rows }: TableResult) => {
  const hasTags = rows.some(({ tag }) => tag);
  return {
    columns: [rowLabel, ...(hasTags ? [messages.tools.result] : []), ...columns.map(({ label }) => label)],
    rows: rows.map(({ name, tag, cells }) => [name, ...(hasTags ? [tag?.label ?? ''] : []), ...cells]),
  };
};

export function resultTable(table: TableResult) {
  const { columns, rows } = cellsOf(table);
  return { columns, rows: rows.map((row) => row.map(cellValue)) };
}

export function csvTable(table: TableResult) {
  const { columns, rows } = resultTable(table);
  if (table.rows.every(({ reasons }) => reasons.length === 0)) return { columns, rows };
  return { columns: [...columns, messages.tools.files.whyColumn], rows: rows.map((row, i) => [...row, table.rows[i].reasons.join(' ')]) };
}

const explanationsOf = ({ rows, notes }: TableResult) =>
  [...rows.filter(({ reasons }) => reasons.length > 0).map(({ name, reasons }) => ({ title: fillText(messages.tools.files.why, { name }), items: reasons })), ...notes];

export const notesTable = (table: TableResult) => ({
  columns: [table.title, ''],
  rows: [[messages.tools.files.summary, table.summary], ...explanationsOf(table).flatMap(({ title, items }) => items.map((item) => [title, item]))],
});

const markdownRow = (cells: string[]) => `| ${cells.map((cell) => cell.replaceAll('|', '\\|')).join(' | ')} |`;

export function resultReport(table: TableResult) {
  const { columns, rows } = cellsOf(table);
  const lines = [markdownRow(columns), markdownRow(columns.map(() => '---')), ...rows.map(markdownRow)];
  const explanations = explanationsOf(table).map(({ title, items }) => `## ${title}\n\n${items.map((item) => `- ${item}`).join('\n')}`);
  return `${[`# ${table.title}`, table.summary, lines.join('\n'), ...explanations].join('\n\n')}\n`;
}
