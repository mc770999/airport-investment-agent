import { runAction } from '@/server/infra/run-action';
import { createReportFileSchema, createTableFileSchema } from './schemas';
import * as service from './service';

export const createTableFile = runAction('createTableFile', createTableFileSchema, service.createTableFile);

export const createReportFile = runAction('createReportFile', createReportFileSchema, service.createReportFile);
