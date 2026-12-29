import 'server-only';
import { consumeStream, createAgentUIStream, createUIMessageStream, createUIMessageStreamResponse, generateId, type InferUIMessageChunk, type LanguageModel } from 'ai';
import { after } from 'next/server';
import { AI_PROVIDERS } from '@/common/data/ai-providers';
import { failureOf, readFailure } from '@/common/errors/action-result';
import { AnswerFailedError, ApiKeyLimitError, ApiKeyNeededError, ModelBusyError } from '@/common/errors/errors';
import type { AskedQuestion } from '@/common/types/question';
import type { MessageFolder } from '@/common/types/file';
import type { AirportMessage } from '@/common/types/airport-message';
import { chooseKeyAndModel } from '../infra/ai/ai-setup';
import { readApiKeys } from '../infra/ai/api-key-cookie';
import { isKeyRefused, isLimitReached, isModelBusy } from '../infra/ai/api-key-errors';
import { createModel } from '../infra/ai/models';
import { ensureVisitorId } from '../infra/visitor-cookie';
import { prepareQuestion, saveAnswer } from '../modules/conversations/public';
import { createAirportAgent } from './airport-agent';
import { describeHiddenParts } from './hidden-parts';
import { stateFrom } from './state';

function toAppError(cause: unknown) {
  if (isKeyRefused(cause)) return new ApiKeyNeededError({ cause });
  if (isLimitReached(cause)) return new ApiKeyLimitError({ cause });
  if (isModelBusy(cause)) return new ModelBusyError({ cause });
  return new AnswerFailedError({ cause });
}

const answerIdOf = (messages: AirportMessage[]) => {
  const last = messages[messages.length - 1];
  return last.role === 'assistant' ? last.id : generateId();
};

const askAgent = async (model: LanguageModel, folder: MessageFolder, messages: AirportMessage[], signal: AbortSignal) =>
  createAgentUIStream({
    agent: await createAirportAgent(model, stateFrom(messages), folder),
    uiMessages: describeHiddenParts(messages),
    abortSignal: signal,
    onError: (error) => JSON.stringify(failureOf(toAppError(error))),
  });

export async function answerQuestion({ id, question, signal }: AskedQuestion) {
  const ownKeys = await readApiKeys();
  const chosen = await chooseKeyAndModel(ownKeys);
  const providerName = chosen && ownKeys.includes(chosen.key) ? AI_PROVIDERS.find(({ id: provider }) => provider === chosen.key.provider)?.name : undefined;
  const prepared = await prepareQuestion({ id, userId: await ensureVisitorId(), question, providerName });
  const { messages } = prepared;

  const model = chosen && createModel(chosen.key, chosen.modelId);
  const answerId = answerIdOf(messages);
  let failed = false;
  const saved = Promise.withResolvers<void>();
  after(() => saved.promise);

  const stream = createUIMessageStream<AirportMessage>({
    originalMessages: messages,
    generateId: () => answerId,
    execute: async ({ writer }) => {
      const askForKey = () => writer.write({ type: 'data-apiKey', data: { status: 'needed' } });
      if (!model) {
        writer.write({ type: 'start' });
        return askForKey();
      }
      for await (const chunk of await askAgent(model, { conversationId: id, messageId: answerId }, messages, signal)) {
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
}
