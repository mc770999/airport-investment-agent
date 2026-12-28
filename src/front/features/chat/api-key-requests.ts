import type { ActionResult } from '@/common/errors/action-result';
import type { ApiKey } from '@/common/schemas/api-key-schema';

const request = async (options: RequestInit): Promise<ActionResult<void>> => (await fetch('/api/api-key', options)).json();

export const saveApiKey = (apiKey: ApiKey) =>
  request({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(apiKey) });

export const removeApiKey = () => request({ method: 'DELETE' });
