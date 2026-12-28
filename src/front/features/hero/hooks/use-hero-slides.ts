import { useEffect, useState } from 'react';
import { HERO_SLIDES, HERO_TIMING_MS } from '../constants';

export function useHeroSlides() {
  const [photoSlide, setPhotoSlide] = useState(0);
  const [textSlide, setTextSlide] = useState(0);
  const [textLeaving, setTextLeaving] = useState(false);
  const [still, setStill] = useState(false);
  const [opened, setOpened] = useState(false);

  useEffect(() => setOpened(true), []);

  useEffect(() => {
    if (still) return;

    const fadeInNextPhoto = () => setPhotoSlide((photoSlide + 1) % HERO_SLIDES.length);
    const fadeOutText = () => setTextLeaving(true);
    const writeNextText = () => {
      setTextSlide(photoSlide);
      setTextLeaving(false);
    };

    const startNextStep = () => {
      if (textLeaving) return setTimeout(writeNextText, HERO_TIMING_MS.fadeText);
      if (photoSlide !== textSlide) return setTimeout(fadeOutText, HERO_TIMING_MS.fadePhoto);
      return setTimeout(fadeInNextPhoto, HERO_TIMING_MS.read);
    };

    const timer = startNextStep();
    return () => clearTimeout(timer);
  }, [still, textLeaving, photoSlide, textSlide]);

  return { photoSlide, textSlide, textLeaving, still, setStill, opened };
}
