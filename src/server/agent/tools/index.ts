import type { MessageFolder } from '@/server/modules/files/public';
import { createReportFileTool, createTableFileTool } from './create-files';

export const airportTools = async (folder: MessageFolder) => ({ createTableFile: createTableFileTool(folder), createReportFile: createReportFileTool(folder) });
