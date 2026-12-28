'use client';
import { usePathname, useRouter } from 'next/navigation';
import { siteSettings } from '@/common/data/config';
import messages from '@/common/messages/en.json';
import type { ConversationSummary } from '@/common/schemas/conversation-schema';
import { Button } from '@/front/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/front/components/ui/dialog';
import { useAction } from '@/front/core/actions/use-action';
import { deleteConversation } from '@/server/modules/conversations/action';
import { useConversations } from '../hooks/use-conversations';

const text = messages.chat.delete;

type DeleteDialogProps = { conversation: ConversationSummary; open: boolean; onOpenChange: (open: boolean) => void };

export function DeleteDialog({ conversation: { id, title }, open, onOpenChange }: DeleteDialogProps) {
  const { conversationId, removeConversation } = useConversations();
  const router = useRouter();
  const pathname = usePathname();
  const { run, pending, error } = useAction(deleteConversation, () => {
    removeConversation(id);
    if (id === conversationId && pathname === siteSettings.chat.path) router.replace(siteSettings.chat.path);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-4 p-6">
        <DialogHeader>
          <DialogTitle className="text-3xl leading-none">{text.title}</DialogTitle>
          <DialogDescription className="line-clamp-3">{text.warning.replace('{title}', title)}</DialogDescription>
        </DialogHeader>
        <p role="alert" className="text-sm text-destructive empty:hidden">{error}</p>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{text.cancel}</DialogClose>
          <Button variant="destructive" disabled={pending} onClick={() => void run(id)}>{text.confirm}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
