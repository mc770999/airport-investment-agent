import { actionResponse, addressOf, audioBody } from '@/server/infra/http';
import { transcribeRecording } from '@/server/modules/voice/action';

export const maxDuration = 60;

export async function POST(request: Request) {
  return actionResponse(await transcribeRecording({ audio: await audioBody(request), address: addressOf(request), signal: request.signal }));
}
