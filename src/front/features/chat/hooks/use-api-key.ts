import { useState } from 'react';
import messages from '@/common/messages/en.json';
import type { ApiKey } from '@/common/schemas/api-key-schema';

export function useApiKey(onDone: () => void) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const send = async (request: RequestInit) => {
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/api-key', request);
      if (!response.ok) return setError((await response.text()) || messages.errors.connectionFailed);
      onDone();
    } catch {
      setError(messages.errors.connectionFailed);
    } finally {
      setSaving(false);
    }
  };

  const saveKey = (apiKey: ApiKey) => send({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(apiKey) });
  const removeKey = () => send({ method: 'DELETE' });

  const clearError = () => setError('');

  return { saving, error, clearError, saveKey, removeKey };
}
