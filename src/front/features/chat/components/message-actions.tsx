'use client';
import { CheckIcon, CopyIcon, PencilIcon, RotateCcwIcon } from 'lucide-react';
import messages from '@/common/messages/en.json';
import type { AirportMessage, MessageAction } from '@/common/types/airport-message';
import { Button } from '@/front/components/ui/button';
import { MessageFooter } from '@/front/components/ui/message';
import { cn } from '@/front/lib/utils';
import { useCopy } from '../hooks/use-copy';
import { textOf } from '../utils';
import { useConversations } from '../hooks/use-conversations';

const text = messages.chat.actions;
const SHOWN_ON_HOVER = 'transition-opacity duration-150 group-focus-within/message:opacity-100 group-hover/message:opacity-100 [@media(hover:hover)]:not-group-hover/message:not-group-focus-within/message:opacity-0';
const ICONS = { copy: CopyIcon, edit: PencilIcon, retry: RotateCcwIcon };

export function MessageActions({ message, onEdit }: { message: AirportMessage; onEdit: () => void }) {
  const { answerAgain, chat: { status } } = useConversations();
  const { copied, copy } = useCopy();
  const fromUser = message.role === 'user';
  const answering = status === 'submitted' || status === 'streaming';
  if (!message.metadata) return <MessageFooter className="h-6" />;

  const run: Record<MessageAction, () => void> = { copy: () => void copy(textOf(message)), edit: onEdit, retry: answerAgain };

  return (
    <MessageFooter className={cn('h-6 gap-0.5', fromUser && SHOWN_ON_HOVER)}>
      <time className={cn('text-[0.6875rem] font-normal text-muted-foreground tabular-nums', fromUser ? 'pe-1' : cn('order-last ps-1', SHOWN_ON_HOVER))}>{message.metadata.time}</time>
      {message.metadata.actions.map((action) => {
        const done = action === 'copy' && copied;
        const Icon = done ? CheckIcon : ICONS[action];
        const label = done ? text.copied : text[action];
        return <Button key={action} variant="ghost" size="icon-xs" className="rounded-full text-muted-foreground hover:text-muted-foreground" disabled={answering && action !== 'copy'} aria-label={label} onClick={run[action]}><Icon /></Button>;
      })}
    </MessageFooter>
  );
}
