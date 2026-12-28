import { AI_PROVIDER } from '@/common/data/ai-provider';

export function hideApiKeys<T>(messages: T): T {
  return JSON.parse(JSON.stringify(messages).replace(new RegExp(AI_PROVIDER.keyPattern, 'g'), '[hidden key]'));
}
