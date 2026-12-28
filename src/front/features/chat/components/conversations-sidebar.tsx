'use client';
import { SquarePenIcon, Trash2Icon } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CHAT_PATH } from '@/common/data/site-constants';
import messages from '@/common/messages/en.json';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuAction, SidebarMenuButton,
  SidebarMenuItem, useSidebar,
} from '@/front/components/ui/sidebar';
import { conversationPath } from '../utils';
import { useConversations } from './chat';
import { ApiKeySettings } from './api-key-settings';

export function ConversationsSidebar() {
  const { conversations, conversationId, startNew, removeConversation } = useConversations();
  const { setOpenMobile } = useSidebar();
  const router = useRouter();
  const pathname = usePathname();

  const closeOnPhone = () => setOpenMobile(false);

  const deleteConversation = (id: string) => {
    removeConversation(id);
    if (id === conversationId && pathname === CHAT_PATH) router.replace(CHAT_PATH);
  };

  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href={CHAT_PATH} />} onClick={() => { startNew(); closeOnPhone(); }}><SquarePenIcon />{messages.chat.newConversation}</SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{messages.chat.conversations}</SidebarGroupLabel>
          <SidebarGroupContent>
            {conversations.length === 0 && <p className="px-2 text-sm text-muted-foreground">{messages.chat.noConversations}</p>}
            <SidebarMenu>
              {conversations.map(({ id, title }) => (
                <SidebarMenuItem key={id}>
                  <SidebarMenuButton isActive={id === conversationId} title={title} render={<Link href={conversationPath(id)} />} onClick={closeOnPhone}><span>{title}</span></SidebarMenuButton>
                  <SidebarMenuAction showOnHover aria-label={messages.chat.deleteConversation.replace('{title}', title)} onClick={() => deleteConversation(id)}><Trash2Icon /></SidebarMenuAction>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu><SidebarMenuItem><ApiKeySettings /></SidebarMenuItem></SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
