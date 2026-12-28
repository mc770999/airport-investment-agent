import type { AiProvider } from '@/common/data/ai-providers';
import type { ActionResult } from '@/common/errors/action-result';
import type { ApiKey } from '@/common/schemas/api-key-schema';
import type { AiSetup } from '@/common/schemas/ai-setup-schema';

const request = async (method: 'GET' | 'POST' | 'DELETE', body?: object): Promise<ActionResult<AiSetup>> =>
  (await fetch('/api/api-key', { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) })).json();

export const loadAiSetup = () => request('GET');
export const saveApiKey = (apiKey: ApiKey) => request('POST', apiKey);
export const removeApiKey = (provider: AiProvider['id']) => request('DELETE', { provider });
