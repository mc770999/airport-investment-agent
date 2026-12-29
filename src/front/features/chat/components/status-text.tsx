import { Bubble, BubbleContent } from '@/front/components/ui/bubble';
import { SURFACE } from '../constants';

export function StatusText({ text }: { text: string }) {
  return <Bubble variant="ghost"><BubbleContent role="status" className="border-0 text-base text-muted-foreground"><p className={SURFACE}>{text}</p></BubbleContent></Bubble>;
}
