import { actionResponse } from '@/server/infra/http';
import { updateTraffic } from '@/server/modules/airports/action';

export const maxDuration = 300;

export async function GET(request: Request) {
  return actionResponse(await updateTraffic(request.headers.get('authorization')));
}
