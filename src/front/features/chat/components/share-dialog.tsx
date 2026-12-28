'use client';
import { useState } from 'react';
import messages from '@/common/messages/en.json';
import type { ConversationSummary } from '@/common/schemas/conversation-schema';
import { Button } from '@/front/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/front/components/ui/dialog';
import { Input } from '@/front/components/ui/input';
import { useAction } from '@/front/core/actions/use-action';
import { changeVisibility } from '@/server/modules/conversations/action';
import { conversationPath } from '../utils';
import { useConversations } from '../hooks/use-conversations';

const text = messages.chat.share;

type ShareDialogProps = { conversation: ConversationSummary; open: boolean; onOpenChange: (open: boolean) => void };

export function ShareDialog({ conversation: { id, visibility }, open, onOpenChange }: ShareDialogProps) {
  const { showVisibility } = useConversations();
  const [copied, setCopied] = useState(false);
  const { run, pending, error } = useAction(changeVisibility, (changed) => {
    showVisibility(id, changed);
    setCopied(false);
  });
  const shared = visibility === 'shared';
  const link = open ? `${window.location.origin}${conversationPath(id)}` : '';

  const copy = () => navigator.clipboard.writeText(link).then(() => setCopied(true), () => setCopied(false));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-4 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-3xl leading-none">{text.title}</DialogTitle>
          <DialogDescription>{shared ? text.isShared : text.isPrivate}</DialogDescription>
        </DialogHeader>
        {shared ? (
          <>
            <div className="flex gap-2">
              <Input readOnly aria-label={text.link} className="h-11" value={link} onFocus={(e) => e.target.select()} />
              <Button className="h-11 px-5" onClick={() => void copy()}>{copied ? text.copied : text.copy}</Button>
            </div>
            <Button variant="outline" className="justify-self-start" disabled={pending} onClick={() => void run({ id, visibility: 'private' })}>{text.stop}</Button>
          </>
        ) : (
          <Button className="h-11 justify-self-start px-5" disabled={pending} onClick={() => void run({ id, visibility: 'shared' })}>{text.create}</Button>
        )}
        <p role="alert" className="text-sm text-destructive empty:hidden">{error}</p>
      </DialogContent>
    </Dialog>
  );
}
