'use client';
import { CheckIcon } from 'lucide-react';
import { type FormEvent, useId, useState } from 'react';
import { AI_PROVIDERS, type AiProvider, providerOfKey } from '@/common/data/ai-providers';
import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';
import { Input } from '@/front/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/front/components/ui/tabs';
import type { AiSetup } from '@/common/types/ai-setup';
import { findOrThrow } from '@/front/lib/find-or-throw';
import { cn } from '@/front/lib/utils';
import { useAction } from '@/front/core/actions/use-action';
import { removeApiKey, saveApiKey } from '../api-key-requests';
import { useConversations } from '../hooks/use-conversations';

const text = messages.chat.apiKey;

type Props = { onSaved?: (providerName: string) => void };

export function ApiKeyForm({ onSaved }: Props) {
  const { ai } = useConversations();
  if (ai.setup) return <LoadedForm setup={ai.setup} onSaved={onSaved} />;
  return ai.failure && <p role="alert" className="text-sm text-destructive">{messages.errors[ai.failure]} <Button variant="outline" size="sm" onClick={() => void ai.load()}>{messages.chat.actions.tryAgain}</Button></p>;
}

function LoadedForm({ setup: { provider: userProvider, keys }, onSaved }: Props & { setup: AiSetup }) {
  const { ai } = useConversations();
  const [provider, setProvider] = useState<AiProvider>(() => findOrThrow(AI_PROVIDERS, ({ id }) => id === userProvider));
  const [apiKey, setApiKey] = useState('');
  const { run: saveKey, pending: saving, error, clearError } = useAction(saveApiKey, (setup) => {
    ai.setSetup(setup);
    setApiKey('');
    onSaved?.(provider.name);
  });
  const { run: removeKey, pending: removing, error: removeError, clearError: clearRemoveError } = useAction(removeApiKey, ai.setSetup);
  const status = findOrThrow(keys, (key) => key.provider === provider.id);
  const errorId = useId();

  const chooseProvider = (id: AiProvider['id']) => {
    setProvider(findOrThrow(AI_PROVIDERS, (choice) => choice.id === id));
    setApiKey('');
    clearError();
    clearRemoveError();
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
        <TabsList aria-label={text.provider} className="grid h-auto! w-full grid-cols-2 sm:flex sm:h-11!">
          {keys.map(({ provider: id, name, ready, label }) => (
            <TabsTrigger key={id} value={id} className="max-sm:h-9">{name}{ready && <CheckIcon role="img" aria-label={label} className="text-success" />}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="flex h-9 items-center justify-between gap-3 text-sm">
        <span className={cn(!status.ready && 'text-muted-foreground')}>{text.current.replace('{provider}', provider.name).replace('{status}', status.label)}</span>
        {status.ready && <Button variant="ghost" size="sm" className="text-muted-foreground" disabled={removing} aria-label={text.removeOf.replace('{provider}', provider.name)} onClick={() => void removeKey(provider.id)}>{text.remove}</Button>}
      </div>
      {status.note && <p className="text-sm text-muted-foreground">{status.note}</p>}
      <div className="flex gap-2">
        <Input
          type="password"
          aria-label={text.label.replace('{provider}', provider.name)}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          autoComplete="off"
          className="h-11 bg-background"
          placeholder={(status.ready ? text.replacePlaceholder : text.placeholder).replace('{provider}', provider.name)}
          value={apiKey}
          onChange={(e) => changeKey(e.target.value)}
        />
        <Button type="submit" className="h-11 px-5">{saving ? text.checking : text.save}</Button>
      </div>
      <p id={errorId} role="alert" className="text-sm text-destructive empty:hidden">{error ?? removeError}</p>
      <a href={provider.keyPageUrl} target="_blank" rel="noreferrer" className="justify-self-start text-sm underline underline-offset-4">{text.getKey.replace('{provider}', provider.name)}</a>
    </form>
  );
}
