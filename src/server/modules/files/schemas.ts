import { z } from 'zod';
import messages from '@/common/messages/en.json';
import { fileSettings } from './config';

const { createTableFile: { input: tableText }, createReportFile: { input: reportText } } = messages.tools;
const { maxColumns, maxRows, maxCellCharacters } = fileSettings.table;

const name = z.string().trim().min(1).max(fileSettings.name.maxCharacters);
const cell = z.string().max(maxCellCharacters);

export const tableFileInput = z
  .object({
    name: name.describe(tableText.name),
    type: z.enum(['xlsx', 'csv']).describe(tableText.type),
    columns: z.array(cell).min(1).max(maxColumns).describe(tableText.columns),
    rows: z.array(z.array(z.union([cell, z.number()]))).min(1).max(maxRows).describe(tableText.rows),
  })
  .refine(({ columns, rows }) => rows.every((row) => row.length === columns.length), tableText.sameLength);

export const reportFileInput = z.object({
  name: name.describe(reportText.name),
  type: z.enum(['pdf', 'md']).describe(reportText.type),
  markdown: z.string().trim().min(1).max(fileSettings.report.maxCharacters).describe(reportText.markdown),
});

export const storedFileInput = z.object({ messageId: z.string().regex(/^[A-Za-z0-9]{1,32}$/), storedName: z.string().regex(/^[A-Za-z0-9]+_[a-z0-9-]+\.(xlsx|csv|pdf|md)$/) });
