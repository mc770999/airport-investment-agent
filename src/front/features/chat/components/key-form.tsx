'use client';
import { type FormEvent, useId, useState } from 'react';
import { KEY_PAGE_URL } from '@/common/data/gemini-key';
import { Button } from '@/front/components/ui/button';
import { Input } from '@/front/components/ui/input';
import { useGeminiKey } from '../hooks/use-gemini-key';

export function KeyForm({ onSaved }: { onSaved: () => void }) {
  const [key, setKey] = useState('');
  const { saving, error, saveKey } = useGeminiKey(onSaved);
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
          aria-label="Gemini key"
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          autoComplete="off"
          className="h-11 bg-background"
          placeholder="Paste your Gemini key"
          value={key}
          onChange={(e) => setKey(e.target.value)}
        />
        <Button type="submit" className="h-11 px-5">{saving ? 'Checking…' : 'Save key'}</Button>
      </div>
      <p id={errorId} role="alert" className="text-sm text-destructive empty:hidden">{error}</p>
      <a href={KEY_PAGE_URL} target="_blank" rel="noreferrer" className="justify-self-start text-sm underline underline-offset-4">Get a key from Google</a>
    </form>
  );
}
