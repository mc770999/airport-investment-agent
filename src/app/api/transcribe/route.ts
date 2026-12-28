import { transcribeRecording } from '@/server/infra/ai/transcribe';
import { actionResponse, audioBody } from '@/server/infra/http';

export const maxDuration = 60;

export async function POST(request: Request) {
  return actionResponse(await transcribeRecording({ audio: await audioBody(request), signal: request.signal }));
}
