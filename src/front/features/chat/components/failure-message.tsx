import { RotateCcwIcon } from 'lucide-react';
import type { ActionFailure } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';
import { Message, MessageContent } from '@/front/components/ui/message';
import { cn } from '@/front/lib/utils';
import { SURFACE } from '../constants';

export function FailureMessage({ failure: { code, canRetry }, onRetry }: { failure: ActionFailure; onRetry: () => void }) {
  return (
    <Message align="start">
      <MessageContent className="tail-start max-w-[92%]">
        <div role="alert" className={cn(SURFACE, 'flex w-fit flex-wrap items-center gap-3 text-base')}>
          <p className="text-destructive">{messages.errors[code]}</p>
          {canRetry && <Button variant="outline" className="rounded-full" onClick={onRetry}><RotateCcwIcon />{messages.chat.actions.tryAgain}</Button>}
        </div>
      </MessageContent>
    </Message>
  );
}
