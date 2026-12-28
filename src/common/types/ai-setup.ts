import type { AiModelId, AiProvider } from '../data/ai-providers';

export type ApiKeyStatus = { provider: AiProvider['id']; name: string; ready: boolean; label: string; canRemove: boolean };
export type ModelGroup = { provider: string; models: { id: AiModelId; name: string; cost: string }[] };
export type AiSetup = { keys: ApiKeyStatus[]; modelGroups: ModelGroup[]; modelId?: AiModelId };
