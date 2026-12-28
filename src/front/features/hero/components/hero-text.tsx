'use client';
import messages from '@/common/messages/en.json';
import { cn } from '@/front/lib/utils';
import { HERO_SLIDES } from '../constants';
import { useHero } from './hero';

export function HeroText() {
  const { textSlide, textLeaving, still, animated } = useHero();
  const { title, description } = HERO_SLIDES[textSlide];

  return (
    <div inert={still} className={cn('col-start-1 row-start-1 flex w-full max-w-6xl flex-col items-center justify-end pt-20 pb-10', still && 'opacity-0', animated && 'transition-opacity duration-500 ease-in-out')}>
      <h1 className="sr-only">{messages.common.appName}</h1>
      <ul className="sr-only">
        {HERO_SLIDES.map((slide) => <li key={slide.title}>{slide.title}: {slide.description}</li>)}
      </ul>
      <div key={title} aria-hidden className={cn('text-balance transition-opacity duration-900 ease-in-out', textLeaving && 'opacity-0')}>
        <p className="animate-write px-3 pb-[0.18em] font-heading text-6xl leading-none tracking-tight sm:text-8xl lg:text-9xl">{title}</p>
        <p className="mt-3 min-h-[2lh] animate-write px-3 text-lg [animation-delay:1500ms] sm:min-h-lh sm:text-2xl">{description}</p>
      </div>
    </div>
  );
}
