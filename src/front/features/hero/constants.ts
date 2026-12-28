import messages from '@/common/messages/en.json';
import aboveClouds from '@/front/photos/above-clouds.jpg';
import clouds from '@/front/photos/clouds.jpg';
import runway from '@/front/photos/runway.jpg';
import takeoff from '@/front/photos/takeoff.jpg';
import terminal from '@/front/photos/terminal.jpg';

const { expansion, congestion, longHaul, unmetDemand, everyAnswer } = messages.hero.slides;

export const HERO_SLIDES = [
  { photo: runway, ...expansion },
  { photo: terminal, ...congestion },
  { photo: clouds, ...longHaul },
  { photo: takeoff, ...unmetDemand },
  { photo: aboveClouds, ...everyAnswer },
];

export const HERO_TIMING_MS = { read: 5200, fadePhoto: 1800, fadeText: 900 };
