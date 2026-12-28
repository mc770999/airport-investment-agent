'use client';
import { createContext, type ReactNode, useContext } from 'react';
import { SidebarProvider } from '@/front/components/ui/sidebar';
import { useAirportConversations } from '../hooks/use-airport-conversations';

const ChatContext = createContext<ReturnType<typeof useAirportConversations> | null>(null);

export function useConversations() {
  const conversations = useContext(ChatContext);
  if (!conversations) throw new Error('Chat parts must be inside <Chat>');
  return conversations;
}

export function useAirportChat() {
  return useConversations().chat;
}

export function Chat({ children }: { children: ReactNode }) {
  return (
    <ChatContext.Provider value={useAirportConversations()}>
      <SidebarProvider defaultOpen={false}>{children}</SidebarProvider>
    </ChatContext.Provider>
  );
}

export function BeforeFirstQuestion({ children }: { children: ReactNode }) {
  return useAirportChat().messages.length === 0 && children;
}

export function AfterFirstQuestion({ children }: { children: ReactNode }) {
  return useAirportChat().messages.length > 0 && children;
}
