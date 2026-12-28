import messages from '@/common/messages/en.json';
import clouds from '@/front/photos/clouds.jpg';
import runway from '@/front/photos/runway.jpg';
import takeoff from '@/front/photos/takeoff.jpg';
import terminal from '@/front/photos/terminal.jpg';

export const STREAM_THROTTLE_MS = 100;
export const END_DISTANCE_PX = 48;
export const COPIED_MS = 2000;

const { expansion, congestion, longHaul, unmetDemand } = messages.chat.examples;

export const EXAMPLE_QUESTIONS = [
  { photo: terminal, ...expansion },
  { photo: takeoff, ...congestion },
  { photo: clouds, ...longHaul },
  { photo: runway, ...unmetDemand },
];
