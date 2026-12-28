'use client';
import { createContext, type ReactNode, useContext } from 'react';
import { useHeroSlides } from '../hooks/use-hero-slides';

const HeroContext = createContext<ReturnType<typeof useHeroSlides> | null>(null);

export function useHero() {
  const hero = useContext(HeroContext);
  if (!hero) throw new Error('Hero parts must be inside <Hero>');
  return hero;
}

export function Hero({ children }: { children: ReactNode }) {
  return (
    <HeroContext.Provider value={useHeroSlides()}>
      <main className="relative isolate grid min-h-dvh grid-rows-[1fr_auto_1fr] justify-items-center overflow-hidden bg-black px-5 text-center text-white">
        {children}
      </main>
    </HeroContext.Provider>
  );
}
