'use client';
import type { ReactNode } from 'react';
import { cn } from '@/front/lib/utils';
import { useInConversation } from '../hooks/use-in-conversation';
import { usePageScrolled } from '../hooks/use-page-scrolled';

export function SiteHeader({ children }: { children: ReactNode }) {
  const inConversation = useInConversation();
  const scrolled = usePageScrolled() && !inConversation;

  return (
    <header
      data-conversation={inConversation || undefined}
      className={cn(
        'pointer-events-none sticky top-0 z-20 -mb-16 flex h-16 shrink-0 items-center gap-2 px-4 transition-[background-color,backdrop-filter] duration-300 *:pointer-events-auto',
        scrolled && 'bg-background/50 backdrop-blur-lg',
      )}
    >
      {children}
    </header>
  );
}
