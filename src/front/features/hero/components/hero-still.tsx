'use client';
import { type ReactNode, useEffect } from 'react';
import { cn } from '@/front/lib/utils';
import { useHero } from './hero';

export function HeroStill({ children }: { children: ReactNode }) {
  const { animated, setStill } = useHero();

  useEffect(() => {
    setStill(true);
    return () => setStill(false);
  }, [setStill]);

  return (
    <div className={cn('dark flex min-h-0 w-full max-w-3xl flex-col pt-10 pb-5 text-start text-foreground duration-700 animate-in fade-in fill-mode-backwards', animated && 'delay-1000')}>
      {children}
    </div>
  );
}
