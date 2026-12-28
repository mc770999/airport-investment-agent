'use client';
import { KeyRoundIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/front/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/front/components/ui/dialog';
import { SidebarMenuButton } from '@/front/components/ui/sidebar';
import { useGeminiKey } from '../hooks/use-gemini-key';
import { KeyForm } from './key-form';
import { KeyPrivacy } from './key-privacy';

export function KeySettings() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const { saving, error, removeKey } = useGeminiKey(close);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<SidebarMenuButton size="lg" />}><KeyRoundIcon />Gemini key</DialogTrigger>
      <DialogContent className="gap-4 p-6 sm:max-w-lg">
        <DialogHeader><DialogTitle className="text-3xl leading-none">Gemini key</DialogTitle></DialogHeader>
        <KeyForm onSaved={close} />
        <KeyPrivacy />
        <Button variant="outline" className="justify-self-start" disabled={saving} onClick={() => void removeKey()}>Remove saved key</Button>
        <p role="alert" className="text-sm text-destructive empty:hidden">{error}</p>
      </DialogContent>
    </Dialog>
  );
}
