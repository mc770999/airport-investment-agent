'use client';
import { SquarePenIcon } from 'lucide-react';
import Link from 'next/link';
import { siteSettings } from '@/common/data/config';
import messages from '@/common/messages/en.json';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton,
  SidebarMenuItem, useSidebar,
} from '@/front/components/ui/sidebar';
import { conversationPath } from '../utils';
import { useConversations } from '../hooks/use-conversations';
import { ApiKeyButton } from './api-key-button';
import { ConversationMenu } from './conversation-menu';
import { SiteName } from './site-name';

export function ConversationsSidebar() {
  const { conversations, listFailure, conversationId, startNew } = useConversations();
  const { setOpenMobile } = useSidebar();

  const closeOnPhone = () => setOpenMobile(false);

  return (
    <Sidebar>
      <SidebarHeader>
        <SiteName />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href={siteSettings.chat.path} />} onClick={() => { startNew(); closeOnPhone(); }}><SquarePenIcon />{messages.chat.newConversation}</SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{messages.chat.conversations}</SidebarGroupLabel>
          <SidebarGroupContent>
            {conversations.length === 0 && <p className="px-2 text-sm text-muted-foreground">{listFailure ? messages.errors[listFailure] : messages.chat.noConversations}</p>}
            <SidebarMenu>
              {conversations.map((conversation) => (
                <SidebarMenuItem key={conversation.id}>
                  <SidebarMenuButton isActive={conversation.id === conversationId} title={conversation.title} render={<Link href={conversationPath(conversation.id)} />} onClick={closeOnPhone}><span>{conversation.title}</span></SidebarMenuButton>
                  <ConversationMenu conversation={conversation} />
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu><SidebarMenuItem><ApiKeyButton /></SidebarMenuItem></SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
