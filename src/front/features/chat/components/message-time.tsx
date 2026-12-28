import type { AirportMessage } from '@/common/types/airport-message';
import { cn } from '@/front/lib/utils';

export function MessageTime({ message, className }: { message: AirportMessage; className?: string }) {
  return <time className={cn('px-1 text-[0.6875rem] font-normal text-muted-foreground tabular-nums', className)}>{message.metadata?.time}</time>;
}
