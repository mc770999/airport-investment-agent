import { useEffect, useState } from 'react';
import type { AiModelId } from '@/common/data/ai-providers';
import type { AiSetup } from '@/common/types/ai-setup';
import { loadAiSetup } from '../api-key-requests';

export function useAiSetup() {
  const [setup, setSetup] = useState<AiSetup | undefined>();
  const [keysOpen, setKeysOpen] = useState(false);

  useEffect(() => {
    void loadAiSetup().then((result) => result.ok && setSetup(result.data)).catch(() => undefined);
  }, []);

  const setModelId = (modelId: AiModelId) => setSetup((current) => current && { ...current, modelId });
  return { keys: setup?.keys ?? [], modelGroups: setup?.modelGroups ?? [], modelId: setup?.modelId, loaded: setup !== undefined, setSetup, setModelId, keysOpen, setKeysOpen };
}
