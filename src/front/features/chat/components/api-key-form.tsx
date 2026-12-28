'use client';
import { type FormEvent, useId, useState } from 'react';
import { AI_PROVIDERS, type AiProvider, providerOfKey } from '@/common/data/ai-providers';
import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';
import { Input } from '@/front/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/front/components/ui/tabs';
import { useAction } from '@/front/core/actions/use-action';
import { saveApiKey } from '../api-key-requests';

const text = messages.chat.apiKey;

export function ApiKeyForm({ onSaved }: { onSaved: (providerName: string) => void }) {
  const [provider, setProvider] = useState<AiProvider>(AI_PROVIDERS[0]);
  const [apiKey, setApiKey] = useState('');
  const { run: saveKey, pending: saving, error, clearError } = useAction(saveApiKey, () => onSaved(provider.name));
  const errorId = useId();

  const chooseProvider = (id: AiProvider['id']) => {
    setProvider(AI_PROVIDERS.find((choice) => choice.id === id) ?? AI_PROVIDERS[0]);
    setApiKey('');
    clearError();
  };

  const changeKey = (key: string) => {
    setApiKey(key);
    setProvider(providerOfKey(key.trim()) ?? provider);
    clearError();
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (apiKey.trim() && !saving) void saveKey({ provider: provider.id, apiKey: apiKey.trim() });
  };

  return (
    <form onSubmit={save} className="grid gap-3">
      <Tabs value={provider.id} onValueChange={chooseProvider}>
        <TabsList aria-label={text.provider} className="h-11! w-full">
          {AI_PROVIDERS.map(({ id, name }) => <TabsTrigger key={id} value={id}>{name}</TabsTrigger>)}
        </TabsList>
      </Tabs>
      <div className="flex gap-2">
        <Input
          type="password"
          aria-label={text.label.replace('{provider}', provider.name)}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          autoComplete="off"
          className="h-11 bg-background"
          placeholder={text.placeholder.replace('{provider}', provider.name)}
          value={apiKey}
          onChange={(e) => changeKey(e.target.value)}
        />
        <Button type="submit" className="h-11 px-5">{saving ? text.checking : text.save}</Button>
      </div>
      <p id={errorId} role="alert" className="text-sm text-destructive empty:hidden">{error}</p>
      <a href={provider.keyPageUrl} target="_blank" rel="noreferrer" className="justify-self-start text-sm underline underline-offset-4">{text.getKey.replace('{provider}', provider.name)}</a>
    </form>
  );
}
