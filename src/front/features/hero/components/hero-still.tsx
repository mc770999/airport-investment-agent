'use client';
import { type ReactNode, useState } from 'react';
import { cn } from '@/front/lib/utils';
import { useHero } from './hero';

export function HeroStill({ children }: { children: ReactNode }) {
  const { animated } = useHero();
  const [fadesIn] = useState(animated);

  return (
    <div className={cn('col-start-1 row-start-1 flex w-full min-w-0 max-w-3xl flex-col pt-12 pb-5 text-start', fadesIn && 'delay-1000 duration-700 animate-in fade-in fill-mode-backwards')}>
      {children}
    </div>
  );
}
