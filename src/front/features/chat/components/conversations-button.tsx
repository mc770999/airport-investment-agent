'use client';
import { usePathname } from 'next/navigation';
import { siteSettings } from '@/common/data/config';
import messages from '@/common/messages/en.json';
import { SidebarTrigger } from '@/front/components/ui/sidebar';
import { cn } from '@/front/lib/utils';

export function ConversationsButton() {
  const inChat = usePathname() === siteSettings.chat.path;
  return <SidebarTrigger aria-label={messages.chat.conversations} className={cn('size-9 rounded-full in-data-conversation:bg-background/70 in-data-conversation:backdrop-blur-lg', !inChat && 'invisible')} />;
}
