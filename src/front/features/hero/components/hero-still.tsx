'use client';
import { type ReactNode, useLayoutEffect, useState } from 'react';
import { cn } from '@/front/lib/utils';
import { useHero } from './hero';

export function HeroStill({ children }: { children: ReactNode }) {
  const { setStill, opened } = useHero();
  const [followsQuestion] = useState(opened);

  useLayoutEffect(() => {
    setStill(true);
    return () => setStill(false);
  }, [setStill]);

  return (
    <div className={cn('col-start-1 row-start-1 flex min-h-0 w-full max-w-3xl flex-col pt-12 pb-5 text-start duration-700 animate-in fade-in fill-mode-backwards', followsQuestion && 'delay-1000')}>
      {children}
    </div>
  );
}
