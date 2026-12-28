'use client';
import { SidebarTrigger } from '@/front/components/ui/sidebar';

export function ConversationsButton() {
  return <SidebarTrigger aria-label="Conversations" className="absolute start-4 top-4 z-10 size-9 hover:bg-background/70" />;
}
