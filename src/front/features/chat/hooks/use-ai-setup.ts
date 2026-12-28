import { useCallback, useEffect, useState } from 'react';
import type { AiModelId } from '@/common/data/ai-providers';
import { UNEXPECTED_FAILURE } from '@/common/errors/action-result';
import type { ErrorCode } from '@/common/errors/codes';
import type { AiSetup } from '@/common/schemas/ai-setup-schema';
import { loadAiSetup } from '../api-key-requests';

export function useAiSetup() {
  const [setup, setSetup] = useState<AiSetup>();
  const [failure, setFailure] = useState<ErrorCode>();
  const [keysOpen, setKeysOpen] = useState(false);

  const load = useCallback(async () => {
    setFailure(undefined);
    const result = await loadAiSetup().catch(() => UNEXPECTED_FAILURE);
    if (result.ok) setSetup(result.data);
    else setFailure(result.code);
  }, []);

  useEffect(() => void load(), [load]);

  const setModelId = (modelId: AiModelId) => {
    setSetup((current) => current && { ...current, modelId });
    void load();
  };
  return { setup, failure, load, setSetup, setModelId, keysOpen, setKeysOpen };
}
