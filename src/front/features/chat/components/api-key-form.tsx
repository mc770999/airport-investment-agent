'use client';
import { type FormEvent, useId, useState } from 'react';
import { AI_PROVIDER } from '@/common/data/ai-provider';
import { Button } from '@/front/components/ui/button';
import { Input } from '@/front/components/ui/input';
import { useApiKey } from '../hooks/use-api-key';

export function ApiKeyForm({ onSaved }: { onSaved: () => void }) {
  const [key, setKey] = useState('');
  const { saving, error, saveKey } = useApiKey(onSaved);
  const errorId = useId();

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (key.trim() && !saving) void saveKey(key.trim());
  };

  return (
    <form onSubmit={save} className="grid gap-3">
      <div className="flex gap-2">
        <Input
          type="password"
          aria-label="API key"
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          autoComplete="off"
          className="h-11 bg-background"
          placeholder={`Paste your ${AI_PROVIDER.name} key`}
          value={key}
          onChange={(e) => setKey(e.target.value)}
        />
        <Button type="submit" className="h-11 px-5">{saving ? 'Checking…' : 'Save key'}</Button>
      </div>
      <p id={errorId} role="alert" className="text-sm text-destructive empty:hidden">{error}</p>
      <a href={AI_PROVIDER.keyPageUrl} target="_blank" rel="noreferrer" className="justify-self-start text-sm underline underline-offset-4">Get a {AI_PROVIDER.name} key</a>
    </form>
  );
}
