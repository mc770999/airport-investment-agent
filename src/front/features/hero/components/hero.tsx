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
          'relative isolate grid min-h-dvh min-w-0 flex-1 justify-items-center overflow-hidden bg-black px-5 py-6 text-center text-white',
          hero.still ? 'h-dvh grid-rows-[1fr_auto_0fr]' : 'grid-rows-[1fr_auto_1fr]',
          hero.animated && 'transition-[grid-template-rows] duration-700 ease-in-out',
        )}
      >
        {children}
      </main>
    </HeroContext.Provider>
  );
}
