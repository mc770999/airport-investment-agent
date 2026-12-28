import { z } from 'zod';
import { defaultModel, providerOfModel } from '@/common/data/ai-providers';
import { apiKeySchema, providerSchema } from '@/common/schemas/api-key-schema';
import { runAction } from '../run-action';
import { readAiSetup } from './ai-setup';
import { removeApiKeyCookie, saveApiKeyCookie } from './api-key-cookie';
import { checkApiKey } from './check-api-key';
import { readModelCookie, removeModelCookie, saveModelCookie } from './model-cookie';

export const getAiSetup = runAction('getAiSetup', z.void(), readAiSetup);

export const saveApiKey = runAction('saveApiKey', apiKeySchema, async (apiKey) => {
  await checkApiKey(apiKey);
  await saveApiKeyCookie(apiKey);
  const modelId = await readModelCookie();
  if (!modelId || providerOfModel(modelId).id !== apiKey.provider) await saveModelCookie(defaultModel(apiKey.provider));
  return readAiSetup();
});

export const removeApiKey = runAction('removeApiKey', z.object({ provider: providerSchema }), async ({ provider }) => {
  await removeApiKeyCookie(provider);
  const modelId = await readModelCookie();
  if (modelId && providerOfModel(modelId).id === provider) await removeModelCookie();
  return readAiSetup();
});
