import 'server-only';
import { runAction } from '@/server/infra/run-action';
import { refreshTables } from './service';
import { refreshTablesInput } from './schemas';

export const refreshData = runAction('refreshData', refreshTablesInput, async (input) => refreshTables(input));
