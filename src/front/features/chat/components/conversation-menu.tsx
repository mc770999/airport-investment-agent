'use client';
import { EllipsisIcon, Trash2Icon } from 'lucide-react';
import messages from '@/common/messages/en.json';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/front/components/ui/dropdown-menu';
import { SidebarMenuAction } from '@/front/components/ui/sidebar';

export function ConversationMenu({ title, onDelete }: { title: string; onDelete: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<SidebarMenuAction showOnHover aria-label={messages.chat.conversationOptions.replace('{title}', title)} />}><EllipsisIcon /></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem variant="destructive" className="py-2" onClick={onDelete}><Trash2Icon />{messages.chat.deleteConversation}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
