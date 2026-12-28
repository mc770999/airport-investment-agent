import messages from '@/common/messages/en.json';
import { cn } from '@/front/lib/utils';

export function EmptyChat({ shown }: { shown: boolean }) {
  return (
    <p inert={!shown} className={cn('col-start-1 row-start-1 self-center px-3 font-heading text-4xl tracking-tight transition-opacity duration-500 ease-in-out sm:text-5xl', shown ? 'delay-400' : 'opacity-0')}>{messages.chat.empty}</p>
  );
}
