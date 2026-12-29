import { RotateCcwIcon } from 'lucide-react';
import type { ActionFailure } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';
import { Message, MessageContent } from '@/front/components/ui/message';

export function FailureMessage({ failure: { code, canRetry }, onRetry }: { failure: ActionFailure; onRetry: () => void }) {
  return (
    <Message align="start">
      <MessageContent className="max-w-[92%]">
        <div role="alert" className="flex flex-wrap items-center gap-3 text-base">
          <p className="text-destructive">{messages.errors[code]}</p>
          {canRetry && <Button variant="outline" className="rounded-full" onClick={onRetry}><RotateCcwIcon />{messages.chat.actions.tryAgain}</Button>}
        </div>
      </MessageContent>
    </Message>
  );
}
