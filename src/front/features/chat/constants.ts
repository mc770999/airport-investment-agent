import clouds from '@/front/photos/clouds.jpg';
import runway from '@/front/photos/runway.jpg';
import takeoff from '@/front/photos/takeoff.jpg';
import terminal from '@/front/photos/terminal.jpg';

export const CONVERSATIONS_KEY = 'airport-advisor.conversations.v1';
export const MAX_CONVERSATIONS = 50;
export const STREAM_THROTTLE_MS = 100;

export const EXAMPLE_QUESTIONS = [
  { photo: terminal, question: 'Which airports in New England are strong candidates for terminal expansion?', measure: 'Looks at demand, gates and finances.' },
  { photo: takeoff, question: 'How does congestion at LA compare with Santa Ana?', measure: 'Looks at delays, takeoff queues and runway use.' },
  { photo: clouds, question: 'What percentage of flights out of Anchorage are long haul?', measure: 'Counts flights of 3,000 miles or more.' },
  { photo: runway, question: 'What is the unmet flight demand at SFO, and why?', measure: 'Estimates it from how full each route is.' },
];
