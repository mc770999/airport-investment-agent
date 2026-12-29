import messages from '@/common/messages/en.json';
import aboveClouds from '@/front/photos/above-clouds.jpg';
import clouds from '@/front/photos/clouds.jpg';
import runway from '@/front/photos/runway.jpg';
import takeoff from '@/front/photos/takeoff.jpg';
import terminal from '@/front/photos/terminal.jpg';

const { expansion, congestion, longFlights, unmetDemand, everyAnswer } = messages.hero.slides;

export const HERO_SLIDES = [
  { photo: runway, ...expansion },
  { photo: terminal, ...congestion },
  { photo: clouds, ...longFlights },
  { photo: takeoff, ...unmetDemand },
  { photo: aboveClouds, ...everyAnswer },
];
