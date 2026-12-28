'use client';
import { EllipsisIcon, ShareIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import messages from '@/common/messages/en.json';
import type { ConversationSummary } from '@/common/schemas/conversation-schema';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/front/components/ui/dropdown-menu';
import { SidebarMenuAction } from '@/front/components/ui/sidebar';
import { DeleteDialog } from './delete-dialog';
import { ShareDialog } from './share-dialog';

export function ConversationMenu({ conversation }: { conversation: ConversationSummary }) {
  const [dialog, setDialog] = useState<'share' | 'delete' | null>(null);
  const close = () => setDialog(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<SidebarMenuAction showOnHover aria-label={messages.chat.conversationOptions.replace('{title}', conversation.title)} />}><EllipsisIcon /></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem className="py-2" onClick={() => setDialog('share')}><ShareIcon />{messages.chat.share.action}</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" className="py-2" onClick={() => setDialog('delete')}><Trash2Icon />{messages.chat.delete.action}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ShareDialog conversation={conversation} open={dialog === 'share'} onOpenChange={close} />
      <DeleteDialog conversation={conversation} open={dialog === 'delete'} onOpenChange={close} />
    </>
  );
}
