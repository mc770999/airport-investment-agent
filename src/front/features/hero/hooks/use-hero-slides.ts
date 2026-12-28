import { useEffect, useState } from 'react';
import { useReducedMotion } from '@/front/core/browser/use-reduced-motion';
import { HERO_SLIDES, HERO_TIMING_MS } from '../constants';

export function useHeroSlides() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [lettersTyped, setLettersTyped] = useState(HERO_SLIDES[0].title.length);
  const [fadingOut, setFadingOut] = useState(false);
  const [playChoice, setPlayChoice] = useState<boolean | null>(null);
  const [still, setStill] = useState(false);
  const reducedMotion = useReducedMotion();

  const animated = playChoice ?? !reducedMotion;
  const playing = animated && !still;
  const { title, description } = HERO_SLIDES[activeSlide];

  useEffect(() => {
    if (!playing) return;

    const showNextPhoto = () => {
      setActiveSlide((activeSlide + 1) % HERO_SLIDES.length);
      setLettersTyped(0);
      setFadingOut(false);
    };
    const typeNextLetter = () => setLettersTyped(lettersTyped + 1);
    const startFadeOut = () => setFadingOut(true);

    const scheduleNextStep = () => {
      if (fadingOut) return setTimeout(showNextPhoto, HERO_TIMING_MS.fadeOut);
      if (lettersTyped === 0) return setTimeout(typeNextLetter, HERO_TIMING_MS.movePhoto);
      if (lettersTyped < title.length) return setTimeout(typeNextLetter, HERO_TIMING_MS.typeLetter);
      return setTimeout(startFadeOut, HERO_TIMING_MS.read);
    };

    const timer = scheduleNextStep();
    return () => clearTimeout(timer);
  }, [playing, fadingOut, lettersTyped, activeSlide, title]);

  return {
    activeSlide,
    title: playing ? title.slice(0, lettersTyped) : title,
    description,
    titleComplete: !playing || lettersTyped === title.length,
    fadingOut: playing && fadingOut,
    animated,
    playing,
    still,
    setStill,
    togglePlaying: () => setPlayChoice(!playing),
  };
}
