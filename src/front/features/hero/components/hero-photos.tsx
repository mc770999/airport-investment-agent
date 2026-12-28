'use client';
import Image from 'next/image';
import { cn } from '@/front/lib/utils';
import { HERO_SLIDES } from '../constants';
import { useHero } from './hero';

const WAITING = 'scale-100 opacity-0';
const UNDERNEATH = 'z-1 scale-106 opacity-100 transition-[scale] duration-[11s] ease-linear';
const FADING_IN = 'z-2 scale-106 opacity-100 transition-[opacity,scale] [transition-duration:1800ms,11s] [transition-timing-function:ease-in-out,linear]';

export function HeroPhotos() {
  const { photoSlide, still, animated } = useHero();
  const previousSlide = (photoSlide - 1 + HERO_SLIDES.length) % HERO_SLIDES.length;

  const placeOf = (slide: number) => {
    if (slide === photoSlide) return FADING_IN;
    if (slide === previousSlide) return UNDERNEATH;
    return WAITING;
  };

  return (
    <div aria-hidden className="absolute inset-0 -z-10">
      <div className="sticky top-0 h-dvh overflow-hidden">
      {HERO_SLIDES.map(({ photo, title }, i) => (
        <Image
          key={title}
          src={photo}
          alt=""
          fill
          placeholder="blur"
          preload={i === 0}
          loading={i === 0 ? undefined : 'eager'}
          fetchPriority={i === 0 ? 'high' : 'low'}
          sizes="max(100vw, 150vh)"
          className={cn('object-cover will-change-[opacity,scale]', placeOf(i))}
        />
      ))}
      <div className="absolute inset-0 z-3 bg-linear-to-b from-background/55 via-background/45 via-50% to-transparent to-85%" />
      <div className={cn('absolute inset-0 z-3 bg-background', still ? 'opacity-65' : 'opacity-0', animated && 'transition-opacity duration-1000 ease-in-out', animated && still && 'delay-700')} />
      </div>
    </div>
  );
}
