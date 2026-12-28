import type { AiModelId, AiProvider } from '../data/ai-providers';

type ApiKeyStatus = { provider: AiProvider['id']; name: string; ready: boolean; label: string };
type ModelGroup = { provider: string; models: { id: AiModelId; name: string; cost: string }[] };
/** `provider` is the one the user works with. It is first in `keys` and `modelGroups`; the others are secondary. */
export type AiSetup = { provider: AiProvider['id']; keys: ApiKeyStatus[]; modelGroups: ModelGroup[]; modelId?: AiModelId; canRecord: boolean };
