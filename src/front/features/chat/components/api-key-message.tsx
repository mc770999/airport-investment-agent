'use client';
import type { AirportDataParts } from '@/common/types/airport-message';
import { useConversations } from '../hooks/use-conversations';
import { ApiKeyCard } from './api-key-card';
import { ApiKeySaved } from './api-key-saved';

export function ApiKeyMessage({ data }: { data: AirportDataParts['apiKey'] }) {
  const { answerWithKey } = useConversations();

  if (data.status === 'saved') return <ApiKeySaved providerName={data.providerName} />;
  return <ApiKeyCard onSaved={answerWithKey} />;
}
