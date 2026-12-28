'use client';
import { HouseIcon } from 'lucide-react';
import Link from 'next/link';
import { siteSettings } from '@/common/data/config';
import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';
import { useGoHome } from '../hooks/use-go-home';

export function HomeButton() {
  return (
    <Button variant="ghost" size="icon" nativeButton={false} className="hidden size-9 rounded-full bg-background/70 backdrop-blur-lg in-data-conversation:inline-flex" aria-label={messages.common.home} title={messages.common.home} render={<Link href={siteSettings.home.path} />} onClick={useGoHome()}><HouseIcon /></Button>
  );
}
