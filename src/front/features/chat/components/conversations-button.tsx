'use client';
import { SidebarTrigger } from '@/front/components/ui/sidebar';

export function ConversationsButton() {
  return <SidebarTrigger aria-label="Conversations" className="absolute start-4 top-4 z-10 size-9 text-white hover:bg-white/20 hover:text-white" />;
}
