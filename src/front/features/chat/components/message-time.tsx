import type { AirportMessage } from '@/common/types/airport-message';
import { cn } from '@/front/lib/utils';
import { shortTime } from '../utils';

export function MessageTime({ message: { metadata }, className }: { message: AirportMessage; className?: string }) {
  if (!metadata) return null;
  return <time dateTime={metadata.sentAt} className={cn('px-1 text-[0.6875rem] font-normal text-muted-foreground tabular-nums', className)}>{shortTime(new Date(metadata.sentAt))}</time>;
}
