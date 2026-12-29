import 'server-only';
import { generateId } from 'ai';
import { fileSettings } from '@/common/data/config';
import { AppError, FileLimitReachedError, FileNotFoundError, FileNotSavedError, ResultNotFoundError } from '@/common/errors/errors';
import messages from '@/common/messages/en.json';
import type { MessageFolder, ResultFile } from '@/common/types/file';
import type { FileResult, TableResult } from '@/common/types/tool-result';
import { pdfDocument } from '@/server/infra/documents/report-document';
import { csvDocument, excelDocument } from '@/server/infra/documents/table-documents';
import { storageConnected } from '@/server/infra/storage';
import { FILE_TYPES } from './constants';
import * as repository from './repository';
import type { CreateReportFileInput, CreateTableFileInput, ExportResultInput } from './types';
import { csvTable, fileName, folderPath, notesTable, resultReport, resultTable, shownName, sizeText } from './utils';

const text = messages.tools.files;

type NewFile = { folder: MessageFolder; number: number; file: ResultFile; content: () => Buffer | Promise<Buffer>; origin: string };

async function saveFile({ folder, number, file: { name, type }, content, origin }: NewFile): Promise<FileResult> {
  if (number > fileSettings.answer.maxFiles) throw new FileLimitReachedError();
  const { label, contentType } = FILE_TYPES[type];
  const shown = fileName(name, type);
  const storedName = `${generateId()}_${shown}`;
  const document = await content();
  try {
    await repository.saveFile(`${folderPath(folder)}/${storedName}`, document, contentType);
  } catch (cause) {
    throw cause instanceof AppError ? cause : new FileNotSavedError({ cause });
  }
  return { kind: 'file', messageId: folder.messageId, storedName, name: shown, details: `${label}, ${sizeText(document.length)}. ${origin}` };
}

function resultDocument({ name, type }: ResultFile, table: TableResult) {
  switch (type) {
    case 'xlsx': return excelDocument([{ name: text.resultSheet, ...resultTable(table) }, { name: text.notesSheet, ...notesTable(table) }]);
    case 'csv': return csvDocument(csvTable(table));
    case 'pdf': return pdfDocument(name, resultReport(table), { wide: true });
    case 'md': return Buffer.from(resultReport(table));
  }
}

export async function exportResult({ table, file, ...place }: ExportResultInput) {
  if (!table) throw new ResultNotFoundError();
  return saveFile({ ...place, file, content: () => resultDocument(file, table), origin: text.calculated });
}

export const createTableFile = async ({ file, ...place }: CreateTableFileInput) =>
  saveFile({ ...place, file, content: () => (file.type === 'csv' ? csvDocument(file) : excelDocument([{ ...file, name: text.aiSheet }])), origin: text.byAi });

export async function createReportFile({ file, ...place }: CreateReportFileInput) {
  const report = `${file.markdown}\n\n---\n\n*${text.byAi}*\n`;
  return saveFile({ ...place, file, content: () => (file.type === 'md' ? Buffer.from(report) : pdfDocument(file.name, report)), origin: text.byAi });
}

export async function findDownloadUrl(folder: MessageFolder, storedName: string) {
  try {
    return await repository.createDownloadUrl(`${folderPath(folder)}/${storedName}`, shownName(storedName));
  } catch (cause) {
    throw cause instanceof AppError ? cause : new FileNotFoundError({ cause });
  }
}

export async function removeMessageFiles(folder: MessageFolder, keptNames: string[] = []) {
  if (!storageConnected) return;
  const path = folderPath(folder);
  const unused = (await repository.findNames(path)).filter((name) => !keptNames.includes(name));
  if (unused.length > 0) await repository.removeFiles(unused.map((name) => `${path}/${name}`));
}

export async function removeConversationFiles(conversationId: string) {
  if (!storageConnected) return;
  const messageIds = await repository.findNames(conversationId);
  await Promise.all(messageIds.map((messageId) => removeMessageFiles({ conversationId, messageId })));
}
