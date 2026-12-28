import { useState } from 'react';
import type { ApiKey } from '@/common/schemas/api-key-schema';

const CONNECTION_FAILED = 'The connection failed. Try again.';

export function useApiKey(onDone: () => void) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const send = async (request: RequestInit) => {
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/api-key', request);
      if (!response.ok) return setError((await response.text()) || CONNECTION_FAILED);
      onDone();
    } catch {
      setError(CONNECTION_FAILED);
    } finally {
      setSaving(false);
    }
  };

  const saveKey = (apiKey: ApiKey) => send({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(apiKey) });
  const removeKey = () => send({ method: 'DELETE' });

  const clearError = () => setError('');

  return { saving, error, clearError, saveKey, removeKey };
}
