'use client';
import Image from 'next/image';
import { cn } from '@/front/lib/utils';
import { HERO_SLIDES } from '../constants';
import { useHero } from './hero';

const SLOTS = [
  'start-0 w-[18%]',
  'start-[18%] w-[64%]',
  'start-[82%] w-[18%]',
  'start-full w-[18%] -z-10',
  '-start-[18%] w-[18%] -z-10',
];
const CENTER_SLOT = 1;

export function HeroPhotos() {
  const { activeSlide, animated, still } = useHero();

  return (
    <div aria-hidden className="absolute inset-0 -z-10">
      {HERO_SLIDES.map(({ photo }, i) => {
        const slot = (i - activeSlide + CENTER_SLOT + SLOTS.length) % SLOTS.length;
        const centered = slot === CENTER_SLOT;
        return (
          <div key={photo} className={cn('absolute inset-y-0 overflow-hidden px-0.5', SLOTS[slot], animated && 'transition-[inset-inline-start,width] duration-1000 ease-in-out')}>
            <div className="relative size-full">
              <Image src={photo} alt="" fill preload={i === 0} loading={i === 0 ? undefined : 'eager'} sizes="(max-width: 640px) 150vh, 100vw" className="object-cover" />
              <div className={cn('absolute inset-0 bg-black', still && 'opacity-80', !still && (centered ? 'opacity-40' : 'opacity-70'), animated && 'transition-opacity duration-1000', animated && still && 'delay-700')} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
