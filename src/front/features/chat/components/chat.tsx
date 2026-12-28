'use client';
import { useChat } from '@ai-sdk/react';
import { createContext, type ReactNode, useContext } from 'react';
import type { AirportMessage } from '@/common/types/airport-message';

const ChatContext = createContext<ReturnType<typeof useChat<AirportMessage>> | null>(null);

export function useAirportChat() {
  const chat = useContext(ChatContext);
  if (!chat) throw new Error('Chat parts must be inside <Chat>');
  return chat;
}

export function Chat({ children }: { children: ReactNode }) {
  return <ChatContext.Provider value={useChat<AirportMessage>()}>{children}</ChatContext.Provider>;
}

export function BeforeFirstQuestion({ children }: { children: ReactNode }) {
  return useAirportChat().messages.length === 0 && children;
}

export function AfterFirstQuestion({ children }: { children: ReactNode }) {
  return useAirportChat().messages.length > 0 && children;
}
