import 'server-only';
import { AI_PROVIDERS, defaultModel, providerOfModel } from '@/common/data/ai-providers';
import messages from '@/common/messages/en.json';
import type { ApiKey } from '@/common/schemas/api-key-schema';
import type { AiSetup } from '@/common/types/ai-setup';
import { readApiKeys } from './api-key-cookie';
import { readModelCookie } from './model-cookie';
import { serverKey } from './server-key';

const text = messages.chat.apiKey.status;

export async function chooseKeyAndModel(ownKeys: ApiKey[]) {
  const modelId = await readModelCookie();
  const usable = serverKey ? [...ownKeys, serverKey] : ownKeys;
  const keyOfModel = modelId && usable.find(({ provider }) => provider === providerOfModel(modelId).id);
  if (keyOfModel) return { key: keyOfModel, modelId };
  return usable[0] && { key: usable[0], modelId: defaultModel(usable[0].provider) };
}

export async function readAiSetup(): Promise<AiSetup> {
  const ownKeys = await readApiKeys();
  const chosen = await chooseKeyAndModel(ownKeys);

  const keys = AI_PROVIDERS.map(({ id, name }) => {
    const own = ownKeys.some(({ provider }) => provider === id);
    const fromSite = !own && serverKey?.provider === id;
    return { provider: id, name, ready: own || fromSite, label: own ? text.set : fromSite ? text.site : text.notSet, canRemove: own };
  });
  const modelGroups = AI_PROVIDERS.filter(({ id }) => keys.some(({ provider, ready }) => provider === id && ready)).map(({ name, models }) => ({
    provider: name,
    models: models.map(({ id, name: model, cost }) => ({ id, name: model, cost: messages.chat.model.cost[cost] })),
  }));
  return { keys, modelGroups, modelId: chosen?.modelId };
}
