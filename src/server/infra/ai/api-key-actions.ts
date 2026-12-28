import { z } from 'zod';
import { apiKeySchema } from '@/common/schemas/api-key-schema';
import { runAction } from '../run-action';
import { removeApiKeyCookie, saveApiKeyCookie } from './api-key-cookie';
import { checkApiKey } from './check-api-key';

export const saveApiKey = runAction('saveApiKey', apiKeySchema, async (apiKey) => {
  await checkApiKey(apiKey);
  await saveApiKeyCookie(apiKey);
});

export const removeApiKey = runAction('removeApiKey', z.void(), removeApiKeyCookie);
