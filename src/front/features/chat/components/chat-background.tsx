import { cn } from '@/front/lib/utils';

export function ChatBackground({ shown, animated }: { shown: boolean; animated: boolean }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 -z-10 bg-chat-ground', !shown && 'opacity-0', animated && 'transition-opacity duration-1000 ease-in-out', animated && shown && 'delay-700')}>
      <div className="chat-pattern sticky top-0 h-dvh" />
    </div>
  );
}
