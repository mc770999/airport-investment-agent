import messages from '@/common/messages/en.json';
import clouds from '@/front/photos/clouds.jpg';
import runway from '@/front/photos/runway.jpg';
import takeoff from '@/front/photos/takeoff.jpg';
import terminal from '@/front/photos/terminal.jpg';

const { expansion, congestion, longHaul, unmetDemand } = messages.chat.examples;

export const EXAMPLE_QUESTIONS = [
  { photo: terminal, ...expansion },
  { photo: takeoff, ...congestion },
  { photo: clouds, ...longHaul },
  { photo: runway, ...unmetDemand },
];

export const SHOWN_ON_HOVER = 'transition-opacity duration-150 group-focus-within/message:opacity-100 group-hover/message:opacity-100 [@media(hover:hover)]:not-group-hover/message:not-group-focus-within/message:opacity-0';
