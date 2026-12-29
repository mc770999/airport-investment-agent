import 'server-only';
import { AI_PROVIDERS, defaultModel, providerOfModel, STARTING_PROVIDER } from '@/common/data/ai-providers';
import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import type { ApiKey } from '@/common/types/api-key';
import type { AiSetup } from '@/common/types/ai-setup';
import { readApiKeys } from './api-key-cookie';
import { readModelCookie } from './model-cookie';
import { voiceKey } from './voice-key';

const text = messages.chat.apiKey.status;

export async function chooseKeyAndModel(ownKeys: ApiKey[]) {
  const modelId = await readModelCookie();
  const keyOfModel = modelId && ownKeys.find(({ provider }) => provider === providerOfModel(modelId).id);
  if (keyOfModel) return { key: keyOfModel, modelId };
  return ownKeys[0] && { key: ownKeys[0], modelId: defaultModel(ownKeys[0].provider) };
}

export async function chooseTranscription(ownKeys: ApiKey[]) {
  const chosen = await chooseKeyAndModel(ownKeys);
  const usable = [...ownKeys, ...(voiceKey ? [voiceKey] : [])].flatMap((key) => {
    const modelId = AI_PROVIDERS.find(({ id }) => id === key.provider)?.transcriptionModel;
    return modelId ? [{ key, modelId }] : [];
  });
  return usable.find(({ key }) => key === chosen?.key) ?? usable[0];
}

async function voiceNote(ownKeys: ApiKey[]) {
  const chosen = await chooseTranscription(ownKeys);
  const provider = AI_PROVIDERS.find(({ id }) => id === chosen?.key.provider);
  return provider && fillText(messages.chat.voice.note, { company: provider.company });
}

export async function readAiSetup(): Promise<AiSetup> {
  const ownKeys = await readApiKeys();
  const chosen = await chooseKeyAndModel(ownKeys);
  const userProvider = chosen ? chosen.key.provider : STARTING_PROVIDER.id;
  const providers = [...AI_PROVIDERS.filter(({ id }) => id === userProvider), ...AI_PROVIDERS.filter(({ id }) => id !== userProvider)];

  const keys = providers.map(({ id, name }) => {
    const ready = ownKeys.some(({ provider }) => provider === id);
    const note = id === 'openrouter' ? messages.chat.apiKey.freeModelsNote : undefined;
    return { provider: id, name, ready, label: ready ? text.set : text.notSet, note };
  });
  const modelGroups = providers.filter(({ id }) => keys.some(({ provider, ready }) => provider === id && ready)).map(({ name, models }) => ({
    provider: name,
    models: models.map(({ id, name: model, cost }) => ({ id, name: model, cost: messages.chat.model.cost[cost] })),
  }));
  return { provider: userProvider, keys, modelGroups, modelId: chosen?.modelId, voiceNote: await voiceNote(ownKeys) };
}
