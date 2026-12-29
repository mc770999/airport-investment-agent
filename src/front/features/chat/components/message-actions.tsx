'use client';
import { CheckIcon, CopyIcon, PencilIcon, RotateCcwIcon } from 'lucide-react';
import messages from '@/common/messages/en.json';
import type { AirportMessage, MessageAction } from '@/common/types/airport-message';
import { Button } from '@/front/components/ui/button';
import { useConversations } from '../hooks/use-conversations';
import { useCopy } from '../hooks/use-copy';
import { textOf } from '../utils';

const text = messages.chat.actions;
const ICONS = { copy: CopyIcon, edit: PencilIcon, retry: RotateCcwIcon };

export function MessageActions({ message, onEdit = () => {} }: { message: AirportMessage; onEdit?: () => void }) {
  const { answerAgain, answering } = useConversations();
  const { copied, copy } = useCopy();
  const run: Record<MessageAction, () => void> = { copy: () => void copy(textOf(message)), edit: onEdit, retry: answerAgain };

  return message.metadata?.actions.map((action) => {
    const done = action === 'copy' && copied;
    const Icon = done ? CheckIcon : ICONS[action];
    const label = done ? text.copied : text[action];
    return <Button key={action} variant="ghost" size="icon" className="relative rounded-full text-muted-foreground hover:bg-foreground/7 hover:text-muted-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-y-1.5 pointer-coarse:after:inset-x-0" disabled={answering && action !== 'copy'} aria-label={label} onClick={run[action]}><Icon /></Button>;
  });
}
