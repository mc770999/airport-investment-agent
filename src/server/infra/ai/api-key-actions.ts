import { defaultModel, providerOfModel } from '@/common/data/ai-providers';
import { runAction } from '../run-action';
import { readAiSetup } from './ai-setup';
import { removeApiKeyCookie, saveApiKeyCookie } from './api-key-cookie';
import { checkApiKey } from './check-api-key';
import { readModelCookie, removeModelCookie, saveModelCookie } from './model-cookie';
import { getAiSetupSchema, removeApiKeySchema, saveApiKeySchema } from './schemas';

export const getAiSetup = runAction('getAiSetup', getAiSetupSchema, readAiSetup);

export const saveApiKey = runAction('saveApiKey', saveApiKeySchema, async (apiKey) => {
  await checkApiKey(apiKey);
  await saveApiKeyCookie(apiKey);
  const modelId = await readModelCookie();
  if (!modelId || providerOfModel(modelId).id !== apiKey.provider) await saveModelCookie(defaultModel(apiKey.provider));
  return readAiSetup();
});

export const removeApiKey = runAction('removeApiKey', removeApiKeySchema, async ({ provider }) => {
  await removeApiKeyCookie(provider);
  const modelId = await readModelCookie();
  if (modelId && providerOfModel(modelId).id === provider) await removeModelCookie();
  return readAiSetup();
});
