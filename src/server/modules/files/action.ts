import { runAction } from '@/server/infra/run-action';
import { createReportFileSchema, createTableFileSchema, exportResultSchema } from './schemas';
import * as service from './service';

export const exportResult = runAction('exportResult', exportResultSchema, service.exportResult);

export const createTableFile = runAction('createTableFile', createTableFileSchema, service.createTableFile);

export const createReportFile = runAction('createReportFile', createReportFileSchema, service.createReportFile);
