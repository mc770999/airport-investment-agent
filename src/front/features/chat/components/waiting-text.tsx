import { Bubble, BubbleContent } from '@/front/components/ui/bubble';

export function WaitingText({ text }: { text: string }) {
  return <Bubble variant="ghost"><BubbleContent role="status" className="text-base text-muted-foreground">{text}</BubbleContent></Bubble>;
}
