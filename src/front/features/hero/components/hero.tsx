'use client';
import { createContext, type ReactNode, useContext } from 'react';
import { cn } from '@/front/lib/utils';
import { useHeroSlides } from '../hooks/use-hero-slides';

type HeroState = ReturnType<typeof useHeroSlides> & { still: boolean; animated: boolean };

const HeroContext = createContext<HeroState | null>(null);

export function useHero() {
  const hero = useContext(HeroContext);
  if (!hero) throw new Error('Hero parts must be inside <Hero>');
  return hero;
}

export function Hero({ still, animated, children }: { still: boolean; animated: boolean; children: ReactNode }) {
  const slides = useHeroSlides(still);

  return (
    <HeroContext.Provider value={{ ...slides, still, animated }}>
      <main
        className={cn(
          'relative isolate grid min-h-dvh w-full min-w-0 shrink-0 grid-cols-1 justify-items-center overflow-hidden bg-background px-5 py-6 text-center text-foreground',
          still ? 'h-dvh grid-rows-[1fr_auto_0fr]' : 'grid-rows-[1.5fr_auto_1fr]',
          animated && 'transition-[grid-template-rows] duration-900 ease-[cubic-bezier(0.65,0,0.35,1)]',
        )}
      >
        {children}
      </main>
    </HeroContext.Provider>
  );
}
