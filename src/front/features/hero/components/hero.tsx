'use client';
import { createContext, type ReactNode, useContext } from 'react';
import { cn } from '@/front/lib/utils';
import { useHeroSlides } from '../hooks/use-hero-slides';

const HeroContext = createContext<ReturnType<typeof useHeroSlides> | null>(null);

export function useHero() {
  const hero = useContext(HeroContext);
  if (!hero) throw new Error('Hero parts must be inside <Hero>');
  return hero;
}

export function Hero({ children }: { children: ReactNode }) {
  const hero = useHeroSlides();

  return (
    <HeroContext.Provider value={hero}>
      <main
        className={cn(
          'relative isolate grid min-h-dvh grid-cols-1 transition-[grid-template-rows] duration-900 ease-[cubic-bezier(0.65,0,0.35,1)] w-full shrink-0 justify-items-center overflow-hidden bg-background px-5 py-6 text-center text-foreground',
          hero.still ? 'h-dvh grid-rows-[1fr_auto_0fr]' : 'grid-rows-[1.5fr_auto_1fr]',
        )}
      >
        {children}
      </main>
    </HeroContext.Provider>
  );
}
