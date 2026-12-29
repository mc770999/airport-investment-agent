import { z } from 'zod';
import messages from '../messages/en.json';
import { fileSettings } from '../data/config';
import { tableResultSchema } from './tool-result-schema';

const { exportResult: { input: exportText }, createTableFile: { input: tableText }, createReportFile: { input: reportText } } = messages.tools;
const { maxColumns, maxRows, maxCellCharacters } = fileSettings.table;

const name = z.string().trim().min(1).max(fileSettings.name.maxCharacters);
const cell = z.string().max(maxCellCharacters);

const resultToolSchema = z.enum(['rankCandidates', 'longFlightShare', 'compareCongestion', 'unmetDemand']);

export const shownTableSchema = z.object({ tool: resultToolSchema, table: tableResultSchema });

export const resultFileSchema = z.object({ name: name.describe(exportText.name), type: z.enum(['xlsx', 'csv', 'pdf', 'md']).describe(exportText.type) });
export const chosenResultSchema = resultFileSchema.extend({
  result: resultToolSchema.describe(exportText.result),
  newerResults: z.number().int().min(0).describe(exportText.newerResults),
});

export const tableFileSchema = z
  .object({
    name: name.describe(tableText.name),
    type: z.enum(['xlsx', 'csv']).describe(tableText.type),
    columns: z.array(cell).min(1).max(maxColumns).describe(tableText.columns),
    rows: z.array(z.array(z.union([cell, z.number()]))).min(1).max(maxRows).describe(tableText.rows),
  })
  .refine(({ columns, rows }) => rows.every((row) => row.length === columns.length), tableText.sameLength);

export const reportFileSchema = z.object({
  name: name.describe(reportText.name),
  type: z.enum(['pdf', 'md']).describe(reportText.type),
  markdown: z.string().trim().min(1).max(fileSettings.report.maxCharacters).describe(reportText.markdown),
});

const messageId = z.string().regex(/^[A-Za-z0-9]{1,32}$/);

export const messageFolderSchema = z.object({ conversationId: z.uuid(), messageId });
export const storedFileSchema = z.object({ messageId, storedName: z.string().regex(/^[A-Za-z0-9]+_[a-z0-9-]+\.(xlsx|csv|pdf|md)$/) });
