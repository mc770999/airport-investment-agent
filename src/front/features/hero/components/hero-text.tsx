'use client';
import { APP_NAME } from '@/common/data/site-constants';
import { cn } from '@/front/lib/utils';
import { HERO_SLIDES } from '../constants';
import { useHero } from './hero';

export function HeroText() {
  const { title, description, titleComplete, fadingOut, playing } = useHero();

  return (
    <div className="flex w-full max-w-4xl flex-col items-center justify-end pt-20 pb-8">
      <h1 className="absolute top-6 text-sm font-semibold tracking-[0.3em] uppercase">{APP_NAME}</h1>
      <ul className="sr-only">
        {HERO_SLIDES.map((slide) => <li key={slide.title}>{slide.title}: {slide.description}</li>)}
      </ul>
      <div aria-hidden className={cn('text-balance text-shadow-lg/40 transition-opacity duration-300', fadingOut && 'opacity-0')}>
        <p className="min-h-lh font-heading text-4xl leading-tight font-semibold tracking-tight font-stretch-expanded sm:text-6xl">
          {title}
          {playing && !titleComplete && <span className="ms-1 inline-block h-[0.8em] w-0.5 bg-white" />}
        </p>
        <p className={cn('mt-4 min-h-[2lh] text-base text-white/90 transition-opacity duration-500 sm:min-h-lh sm:text-xl', !titleComplete && 'opacity-0')}>{description}</p>
      </div>
    </div>
  );
}
