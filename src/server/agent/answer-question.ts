import { createAgentUIStreamResponse } from 'ai';
import { z } from 'zod';
import { failureOf } from '@/common/errors/action-result';
import { AnswerFailedError, ApiKeyLimitError, ApiKeyNeededError } from '@/common/errors/errors';
import type { ApiKey } from '@/common/schemas/api-key-schema';
import type { AirportMessage } from '@/common/types/airport-message';
import { readApiKeyCookie } from '../infra/ai/api-key-cookie';
import { isKeyRefused, isLimitReached } from '../infra/ai/api-key-errors';
import { createModel } from '../infra/ai/models';
import { runAction } from '../infra/run-action';
import { createAirportAgent } from './airport-agent';
import { describeHiddenParts, hideKeysInText } from './hidden-parts';

const GOOGLE_KEY = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
const serverKey: ApiKey | undefined = GOOGLE_KEY ? { provider: 'google', apiKey: GOOGLE_KEY } : undefined;

const questionInput = z.object({ messages: z.array(z.custom<AirportMessage>()), signal: z.custom<AbortSignal>() });

function toAppError(cause: unknown) {
  if (isKeyRefused(cause)) return new ApiKeyNeededError({ cause });
  if (isLimitReached(cause)) return new ApiKeyLimitError({ cause });
  return new AnswerFailedError({ cause });
}

export const answerQuestion = runAction('answerQuestion', questionInput, async ({ messages, signal }) => {
  const apiKey = (await readApiKeyCookie()) ?? serverKey;
  if (!apiKey) throw new ApiKeyNeededError();

  return createAgentUIStreamResponse({
    agent: createAirportAgent(createModel(apiKey)),
    uiMessages: describeHiddenParts(hideKeysInText(messages)),
    abortSignal: signal,
    onError: (error) => JSON.stringify(failureOf(toAppError(error))),
  });
});
