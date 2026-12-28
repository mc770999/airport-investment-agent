import { useState } from 'react';
import { chatSettings } from '../config';

export function useCopy() {
  const [copied, setCopied] = useState(false);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), chatSettings.copiedMark.durationMs);
    } catch {
      setCopied(false);
    }
  };

  return { copied, copy };
}
