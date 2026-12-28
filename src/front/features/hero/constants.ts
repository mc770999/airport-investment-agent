import aboveClouds from '@/front/photos/above-clouds.jpg';
import clouds from '@/front/photos/clouds.jpg';
import runway from '@/front/photos/runway.jpg';
import takeoff from '@/front/photos/takeoff.jpg';
import terminal from '@/front/photos/terminal.jpg';

export const HERO_SLIDES = [
  { photo: runway, title: 'Find the next expansion', description: 'Rank the airports in a region by demand, gates and growth.' },
  { photo: terminal, title: 'Compare congestion', description: 'Put two airports side by side and see which is under more strain.' },
  { photo: clouds, title: 'Measure long haul', description: 'See what share of an airport’s flights go the distance.' },
  { photo: takeoff, title: 'Spot unmet demand', description: 'Estimate how many passengers an airport turns away, and why.' },
  { photo: aboveClouds, title: 'Question every answer', description: 'Ask why, change an assumption and see what moves.' },
];

export const HERO_TIMING_MS = { read: 5200, fadePhoto: 1800, fadeText: 900 };
