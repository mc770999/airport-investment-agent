'use client';
import { ChevronDownIcon, KeyRoundIcon } from 'lucide-react';
import type { AiModelId } from '@/common/data/ai-providers';
import messages from '@/common/messages/en.json';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/front/components/ui/dropdown-menu';
import { InputGroupButton } from '@/front/components/ui/input-group';
import { findOrThrow } from '@/front/lib/find-or-throw';
import { useAction } from '@/front/core/actions/use-action';
import { chooseModel } from '@/server/infra/ai/model-actions';
import { useConversations } from '../hooks/use-conversations';

const text = messages.chat.model;

export function ModelPicker() {
  const { ai } = useConversations();
  const { run: choose, error } = useAction(chooseModel, ai.setModelId);
  const openKeys = () => ai.setKeysOpen(true);
  if (!ai.setup && !ai.failure) return null;
  if (!ai.setup || !ai.setup.modelId) return <InputGroupButton className="h-11 rounded-full px-3 text-sm" aria-label={text.addKey} onClick={openKeys}><KeyRoundIcon /><span className="max-sm:hidden">{text.addKey}</span></InputGroupButton>;

  const { modelGroups, modelId } = ai.setup;
  const current = findOrThrow(modelGroups.flatMap(({ models }) => models), ({ id }) => id === modelId);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<InputGroupButton className="h-11 rounded-full px-3 text-sm" aria-label={text.choose.replace('{model}', current.name)} />}><span className="max-sm:hidden">{current.name}</span><ChevronDownIcon /></DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" className="w-64">
          <DropdownMenuRadioGroup value={current.id} onValueChange={(id: AiModelId) => void choose(id)}>
            {modelGroups.map(({ provider, models }) => (
              <DropdownMenuGroup key={provider}>
                <DropdownMenuLabel>{provider}</DropdownMenuLabel>
                {models.map(({ id, name, cost }) => (
                  <DropdownMenuRadioItem key={id} value={id} closeOnClick className="flex-col items-start gap-0 py-2">
                    <span>{name}</span>
                    <span className="text-xs text-muted-foreground">{cost}</span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuGroup>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="py-2" onClick={openKeys}><KeyRoundIcon />{text.manageKeys}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span role="alert" className="sr-only">{error}</span>
    </>
  );
}
