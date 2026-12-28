'use client';
import messages from '@/common/messages/en.json';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/front/components/ui/dialog';
import { ApiKeyForm } from './api-key-form';
import { ApiKeyPrivacy } from './api-key-privacy';
import { useConversations } from '../hooks/use-conversations';

const text = messages.chat.apiKey;

export function ApiKeyDialog() {
  const { ai } = useConversations();

  return (
    <Dialog open={ai.keysOpen} onOpenChange={ai.setKeysOpen}>
      <DialogContent className="gap-4 p-6 sm:max-w-lg">
        <DialogHeader><DialogTitle className="text-3xl leading-none">{text.name}</DialogTitle></DialogHeader>
        <ApiKeyForm />
        <ApiKeyPrivacy />
      </DialogContent>
    </Dialog>
  );
}
