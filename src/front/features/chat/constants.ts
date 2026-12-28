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
