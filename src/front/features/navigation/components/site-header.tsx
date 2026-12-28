'use client';
import type { ReactNode } from 'react';
import { cn } from '@/front/lib/utils';
import { usePageScrolled } from '../hooks/use-page-scrolled';

export function SiteHeader({ children }: { children: ReactNode }) {
  const scrolled = usePageScrolled();

  return (
    <header className={cn('sticky top-0 z-20 -mb-16 flex h-16 shrink-0 items-center gap-2 px-4 transition-[background-color,backdrop-filter] duration-300', scrolled && 'bg-background/50 backdrop-blur-lg')}>
      {children}
    </header>
  );
}
