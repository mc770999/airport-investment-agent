import { answerQuestion } from '@/server/agent/answer-question';
import { actionResponse, jsonBody } from '@/server/infra/http';

export const maxDuration = 60;

export async function POST(request: Request) {
  const answer = await answerQuestion({ ...(await jsonBody(request)), signal: request.signal });
  return answer.ok ? answer.data : actionResponse(answer);
}
