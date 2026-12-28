'use client';
import { KeyRoundIcon } from 'lucide-react';
import { useState } from 'react';
import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/front/components/ui/dialog';
import { SidebarMenuButton } from '@/front/components/ui/sidebar';
import { useAction } from '@/front/core/actions/use-action';
import { removeApiKey } from '../api-key-requests';
import { ApiKeyForm } from './api-key-form';
import { ApiKeyPrivacy } from './api-key-privacy';

export function ApiKeySettings() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const { run: removeKey, pending: saving, error } = useAction(removeApiKey, close);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<SidebarMenuButton size="lg" />}><KeyRoundIcon />{messages.chat.apiKey.name}</DialogTrigger>
      <DialogContent className="gap-4 p-6 sm:max-w-lg">
        <DialogHeader><DialogTitle className="text-3xl leading-none">{messages.chat.apiKey.name}</DialogTitle></DialogHeader>
        <ApiKeyForm onSaved={close} />
        <ApiKeyPrivacy />
        <Button variant="outline" className="justify-self-start" disabled={saving} onClick={() => void removeKey()}>{messages.chat.apiKey.remove}</Button>
        <p role="alert" className="text-sm text-destructive empty:hidden">{error}</p>
      </DialogContent>
    </Dialog>
  );
}
