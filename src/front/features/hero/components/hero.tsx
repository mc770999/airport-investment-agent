'use client';
import { createContext, type ReactNode, useContext } from 'react';
import { cn } from '@/front/lib/utils';
import { HERO_SLIDES } from '../constants';
import { useHeroSlides } from '../hooks/use-hero-slides';

type HeroState = ReturnType<typeof useHeroSlides> & { question: string; still: boolean; animated: boolean };

const HeroContext = createContext<HeroState | null>(null);

export function useHero() {
  const hero = useContext(HeroContext);
  if (!hero) throw new Error('Hero parts must be inside <Hero>');
  return hero;
}

export function Hero({ still, animated, children }: { still: boolean; animated: boolean; children: ReactNode }) {
  const slides = useHeroSlides(still);

  return (
    <HeroContext.Provider value={{ ...slides, question: HERO_SLIDES[slides.textSlide].question, still, animated }}>
      <main
        data-still={still || undefined}
        data-animated={animated || undefined}
        className={cn(
          '@container relative isolate grid [--ask-height:4rem] has-data-notice:[--ask-height:8rem] min-h-dvh w-full min-w-0 shrink-0 grid-cols-1 justify-items-center overflow-clip bg-background px-5 py-6 text-center text-foreground',
          still ? 'grid-rows-[1fr_var(--ask-height)_0fr]' : 'grid-rows-[1.5fr_var(--ask-height)_1fr]',
          animated && 'transition-[grid-template-rows] duration-900 ease-[cubic-bezier(0.65,0,0.35,1)]',
        )}
      >
        {children}
      </main>
    </HeroContext.Provider>
  );
}
