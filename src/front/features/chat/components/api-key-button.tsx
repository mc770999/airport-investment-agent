'use client';
import { KeyRoundIcon } from 'lucide-react';
import messages from '@/common/messages/en.json';
import { SidebarMenuButton } from '@/front/components/ui/sidebar';
import { useConversations } from '../hooks/use-conversations';

export function ApiKeyButton() {
  const { ai } = useConversations();
  return <SidebarMenuButton size="lg" onClick={() => ai.setKeysOpen(true)}><KeyRoundIcon />{messages.chat.apiKey.name}</SidebarMenuButton>;
}
