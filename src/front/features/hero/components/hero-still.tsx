'use client';
import { type ReactNode, useEffect } from 'react';
import { useHero } from './hero';

export function HeroStill({ children }: { children: ReactNode }) {
  const { setStill } = useHero();

  useEffect(() => {
    setStill(true);
    return () => setStill(false);
  }, [setStill]);

  return (
    <div className="col-start-1 row-start-1 flex min-h-0 w-full max-w-3xl flex-col pt-10 pb-5 text-start delay-1000 duration-700 animate-in fade-in fill-mode-backwards">
      {children}
    </div>
  );
}
