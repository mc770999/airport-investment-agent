import 'server-only';
import { generateId } from 'ai';
import { AppError, FileNotFoundError, FileNotSavedError } from '@/common/errors/errors';
import type { MessageFolder, ReportFile, TableFile } from '@/common/types/file';
import type { FileResult } from '@/common/types/tool-result';
import { pdfDocument } from '@/server/infra/documents/report-document';
import { csvDocument, excelDocument } from '@/server/infra/documents/table-documents';
import { storageConnected } from '@/server/infra/storage';
import { FILE_TYPES } from './constants';
import * as repository from './repository';
import type { CreateReportFileInput, CreateTableFileInput } from './types';
import { fileName, folderPath, shownName, sizeText } from './utils';

async function saveFile(folder: MessageFolder, { name, type }: TableFile | ReportFile, content: Buffer): Promise<FileResult> {
  const { label, contentType } = FILE_TYPES[type];
  const shown = fileName(name, type);
  const storedName = `${generateId()}_${shown}`;
  try {
    await repository.saveFile(`${folderPath(folder)}/${storedName}`, content, contentType);
  } catch (cause) {
    throw cause instanceof AppError ? cause : new FileNotSavedError({ cause });
  }
  return { kind: 'file', messageId: folder.messageId, storedName, name: shown, details: `${label}, ${sizeText(content.length)}` };
}

export const createTableFile = async ({ folder, file }: CreateTableFileInput) => saveFile(folder, file, file.type === 'csv' ? csvDocument(file) : await excelDocument(file));

export const createReportFile = async ({ folder, file }: CreateReportFileInput) => saveFile(folder, file, file.type === 'md' ? Buffer.from(file.markdown) : await pdfDocument(file.name, file.markdown));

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
