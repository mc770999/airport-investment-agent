import { answerSchema, questionSchema } from '@/common/schemas/question-schema';
import { answerQuestion } from '@/server/agent/answer-question';
import { actionResponse, jsonBody, lastingSignal } from '@/server/infra/http';
import { runAction } from '@/server/infra/run-action';

export const maxDuration = 60;

const ask = runAction('answerQuestion', { input: questionSchema, output: answerSchema }, answerQuestion);

export async function POST(request: Request) {
  const answer = await ask({ ...(await jsonBody(request)), signal: lastingSignal(request) });
  return answer.ok ? answer.data : actionResponse(answer);
}
