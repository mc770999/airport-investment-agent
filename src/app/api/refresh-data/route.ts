import { actionResponse, jsonBody } from '@/server/infra/http';
import { refreshData } from '@/server/modules/airports/action';

export const POST = async (request: Request) => actionResponse(await refreshData(await jsonBody(request)));
