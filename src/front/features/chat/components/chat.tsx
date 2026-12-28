'use client';
import { usePathname } from 'next/navigation';
import { createContext, type ReactNode, useContext, useState } from 'react';
import { CHAT_PATH } from '@/common/data/site-constants';
import type { ActionResult } from '@/common/errors/action-result';
import type { ConversationSummary } from '@/common/types/conversation';
import { SidebarProvider } from '@/front/components/ui/sidebar';
import { useAirportConversations } from '../hooks/use-airport-conversations';
import { ApiKeyDialog } from './api-key-dialog';

const ChatContext = createContext<ReturnType<typeof useAirportConversations> | null>(null);

export function useConversations() {
  const conversations = useContext(ChatContext);
  if (!conversations) throw new Error('Chat parts must be inside <Chat>');
  return conversations;
}

export function useAirportChat() {
  return useConversations().chat;
}

export function Chat({ saved, children }: { saved: ActionResult<ConversationSummary[]>; children: ReactNode }) {
  const [panelOpen, setPanelOpen] = useState(false);
  const inChat = usePathname() === CHAT_PATH;

  return (
    <ChatContext.Provider value={useAirportConversations(saved)}>
      <SidebarProvider open={inChat && panelOpen} onOpenChange={(open) => setPanelOpen(inChat && open)}>{children}</SidebarProvider>
      <ApiKeyDialog />
    </ChatContext.Provider>
  );
}

export function AfterFirstQuestion({ children }: { children: ReactNode }) {
  return useAirportChat().messages.length > 0 && children;
}
