import { useEffect, useState } from 'react';
import { heroSettings } from '../config';
import { HERO_SLIDES } from '../constants';

export function useHeroSlides(still: boolean) {
  const [photoSlide, setPhotoSlide] = useState(0);
  const [textSlide, setTextSlide] = useState(0);
  const [textLeaving, setTextLeaving] = useState(false);

  useEffect(() => {
    if (still) return;

    const fadeInNextPhoto = () => setPhotoSlide((photoSlide + 1) % HERO_SLIDES.length);
    const fadeOutText = () => setTextLeaving(true);
    const writeNextText = () => {
      setTextSlide(photoSlide);
      setTextLeaving(false);
    };

    const startNextStep = () => {
      if (textLeaving) return setTimeout(writeNextText, heroSettings.text.fadeDurationMs);
      if (photoSlide !== textSlide) return setTimeout(fadeOutText, heroSettings.photo.fadeDurationMs);
      return setTimeout(fadeInNextPhoto, heroSettings.text.readingTimeMs);
    };

    const timer = startNextStep();
    return () => clearTimeout(timer);
  }, [still, textLeaving, photoSlide, textSlide]);

  return { photoSlide, textSlide, textLeaving };
}
