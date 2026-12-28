'use client';
import { PauseIcon, PlayIcon } from 'lucide-react';
import { Button } from '@/front/components/ui/button';
import { useHero } from './hero';

export function HeroPlayButton() {
  const { playing, togglePlaying } = useHero();

  return (
    <Button
      variant="ghost"
      size="icon"
      className="absolute end-4 bottom-4 text-white hover:bg-white/20 hover:text-white"
      aria-label={playing ? 'Pause background animation' : 'Play background animation'}
      onClick={togglePlaying}
    >
      {playing ? <PauseIcon /> : <PlayIcon />}
    </Button>
  );
}
