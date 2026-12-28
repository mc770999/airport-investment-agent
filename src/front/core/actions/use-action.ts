import { useState } from 'react';
import type { ActionResult } from '@/common/errors/action-result';
import type { ErrorCode } from '@/common/errors/codes';
import messages from '@/common/messages/en.json';

export function useAction<Args extends unknown[], T>(action: (...args: Args) => Promise<ActionResult<T>>, onSuccess: (data: T) => void) {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ErrorCode | null>(null);

  const run = async (...args: Args) => {
    setPending(true);
    setFailure(null);
    const result = await action(...args).catch(() => ({ ok: false, code: 'UNEXPECTED' }) as const);
    setPending(false);
    if (result.ok) onSuccess(result.data);
    else setFailure(result.code);
  };

  return { run, pending, error: failure && messages.errors[failure], clearError: () => setFailure(null) };
}
