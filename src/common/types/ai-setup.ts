import type { AiModelId, AiProvider } from '../data/ai-providers';

type ApiKeyStatus = { provider: AiProvider['id']; name: string; ready: boolean; label: string };
type ModelGroup = { provider: string; models: { id: AiModelId; name: string; cost: string }[] };
/** `voiceNote` says where a recording is sent. Without it the visitor cannot record. */
/** `provider` is the one the user works with. It is first in `keys` and `modelGroups`; the others are secondary. */
export type AiSetup = { provider: AiProvider['id']; keys: ApiKeyStatus[]; modelGroups: ModelGroup[]; modelId?: AiModelId; voiceNote?: string };
