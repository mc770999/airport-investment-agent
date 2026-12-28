'use client';
import { usePathname } from 'next/navigation';
import { type ReactNode, useState } from 'react';
import { siteSettings } from '@/common/data/config';
import type { ActionResult } from '@/common/errors/action-result';
import type { ConversationSummary } from '@/common/schemas/conversation-schema';
import { SidebarProvider } from '@/front/components/ui/sidebar';
import { useAirportConversations } from '../hooks/use-airport-conversations';
import { ConversationsContext, useConversations } from '../hooks/use-conversations';
import { ApiKeyDialog } from './api-key-dialog';

export function Chat({ saved, children }: { saved: ActionResult<ConversationSummary[]>; children: ReactNode }) {
  const [panelOpen, setPanelOpen] = useState(false);
  const inChat = usePathname() === siteSettings.chat.path;

  return (
    <ConversationsContext.Provider value={useAirportConversations(saved)}>
      <SidebarProvider open={inChat && panelOpen} onOpenChange={(open) => setPanelOpen(inChat && open)}>{children}</SidebarProvider>
      <ApiKeyDialog />
    </ConversationsContext.Provider>
  );
}

export function AfterFirstQuestion({ children }: { children: ReactNode }) {
  return useConversations().chat.messages.length > 0 && children;
}
