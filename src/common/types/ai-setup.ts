import type { AiModelId, AiProvider } from '../data/ai-providers';

type ApiKeyStatus = { provider: AiProvider['id']; name: string; ready: boolean; label: string; canRemove: boolean };
type ModelGroup = { provider: string; models: { id: AiModelId; name: string; cost: string }[] };
export type AiSetup = { keys: ApiKeyStatus[]; modelGroups: ModelGroup[]; modelId?: AiModelId };
