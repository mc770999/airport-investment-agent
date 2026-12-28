'use client';
import messages from '@/common/messages/en.json';
import { SidebarTrigger } from '@/front/components/ui/sidebar';

export function ConversationsButton() {
  return <SidebarTrigger aria-label={messages.chat.conversations} className="size-9" />;
}
