'use client';
import { SquarePenIcon, Trash2Icon } from 'lucide-react';
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuAction, SidebarMenuButton,
  SidebarMenuItem, useSidebar,
} from '@/front/components/ui/sidebar';
import { useConversations } from './chat';

export function ConversationsSidebar() {
  const { conversations, conversationId, openConversation, startNew, removeConversation } = useConversations();
  const { setOpenMobile } = useSidebar();

  const show = (showConversation: () => void) => {
    showConversation();
    setOpenMobile(false);
  };

  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" onClick={() => show(startNew)}><SquarePenIcon />New conversation</SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Conversations</SidebarGroupLabel>
          <SidebarGroupContent>
            {conversations.length === 0 && <p className="px-2 text-sm text-muted-foreground">Your questions will appear here.</p>}
            <SidebarMenu>
              {conversations.map(({ id, title }) => (
                <SidebarMenuItem key={id}>
                  <SidebarMenuButton isActive={id === conversationId} title={title} onClick={() => show(() => openConversation(id))}><span>{title}</span></SidebarMenuButton>
                  <SidebarMenuAction showOnHover aria-label={`Delete ${title}`} onClick={() => removeConversation(id)}><Trash2Icon /></SidebarMenuAction>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
