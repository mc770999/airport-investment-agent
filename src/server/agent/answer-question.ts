import 'server-only';
import { consumeStream, createAgentUIStream, createUIMessageStream, createUIMessageStreamResponse, generateId, type InferUIMessageChunk, type LanguageModel } from 'ai';
import { after } from 'next/server';
import { z } from 'zod';
import { AI_PROVIDERS, hideApiKeys } from '@/common/data/ai-providers';
import { questionSettings } from '@/common/data/config';
import { failureOf, readFailure } from '@/common/errors/action-result';
import { AnswerFailedError, ApiKeyLimitError, ApiKeyNeededError } from '@/common/errors/errors';
import type { AirportMessage } from '@/common/types/airport-message';
import { chooseKeyAndModel } from '../infra/ai/ai-setup';
import { readApiKeys } from '../infra/ai/api-key-cookie';
import { isKeyRefused, isLimitReached } from '../infra/ai/api-key-errors';
import { createModel } from '../infra/ai/models';
import { runAction } from '../infra/run-action';
import { ensureVisitorId } from '../infra/visitor-cookie';
import { placeNames } from '../modules/airports/public';
import { prepareQuestion, saveAnswer } from '../modules/conversations/public';
import { createAirportAgent } from './airport-agent';
import { describeHiddenParts } from './hidden-parts';

const questionInput = z.object({
  id: z.uuid(),
  question: z.object({ id: z.string().regex(/^[A-Za-z0-9]{1,32}$/), text: z.string().trim().min(1).max(questionSettings.text.maxCharacters).transform(hideApiKeys) }),
  signal: z.custom<AbortSignal>(),
});

function toAppError(cause: unknown) {
  if (isKeyRefused(cause)) return new ApiKeyNeededError({ cause });
  if (isLimitReached(cause)) return new ApiKeyLimitError({ cause });
  return new AnswerFailedError({ cause });
}

const askAgent = async (model: LanguageModel, messages: AirportMessage[], signal: AbortSignal) =>
  createAgentUIStream({
    agent: createAirportAgent(model, await placeNames()),
    uiMessages: describeHiddenParts(messages),
    abortSignal: signal,
    onError: (error) => JSON.stringify(failureOf(toAppError(error))),
  });

export const answerQuestion = runAction('answerQuestion', questionInput, async ({ id, question, signal }) => {
  const ownKeys = await readApiKeys();
  const chosen = await chooseKeyAndModel(ownKeys);
  const providerName = chosen && ownKeys.includes(chosen.key) ? AI_PROVIDERS.find(({ id: provider }) => provider === chosen.key.provider)?.name : undefined;
  const prepared = await prepareQuestion({ id, userId: await ensureVisitorId(), question, providerName });
  const { messages } = prepared;

  const model = chosen && createModel(chosen.key, chosen.modelId);
  let failed = false;
  const saved = Promise.withResolvers<void>();
  after(() => saved.promise);

  const stream = createUIMessageStream<AirportMessage>({
    originalMessages: messages,
    generateId,
    execute: async ({ writer }) => {
      const askForKey = () => writer.write({ type: 'data-apiKey', data: { status: 'needed' } });
      if (!model) {
        writer.write({ type: 'start' });
        return askForKey();
      }
      for await (const chunk of await askAgent(model, messages, signal)) {
        if (chunk.type === 'error' && readFailure(chunk.errorText).code === 'API_KEY_NEEDED') {
          askForKey();
          continue;
        }
        failed ||= chunk.type === 'error' || chunk.type === 'abort';
        writer.write(chunk as InferUIMessageChunk<AirportMessage>);
      }
    },
    onError: (error) => {
      failed = true;
      return JSON.stringify(failureOf(toAppError(error)));
    },
    onEnd: ({ responseMessage }) => saveAnswer(prepared, responseMessage, { failed }).then(saved.resolve, saved.reject),
  });

  return createUIMessageStreamResponse({ stream, consumeSseStream: consumeStream });
});
