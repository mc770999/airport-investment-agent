import { LoaderCircleIcon, MicIcon, SquareIcon } from 'lucide-react';
import messages from '@/common/messages/en.json';
import { InputGroupButton } from '@/front/components/ui/input-group';
import type { VoiceStatus } from '../hooks/use-voice-question';

const text = messages.chat.voice;

export function VoiceButton({ status, onStart, onFinish }: { status: VoiceStatus; onStart: () => void; onFinish: () => void }) {
  const listening = status === 'listening';

  return (
    <>
      <InputGroupButton
        variant={listening ? 'destructive' : 'ghost'}
        className="size-11 rounded-full"
        aria-label={listening ? text.finish : text.record}
        aria-disabled={status === 'transcribing'}
        onClick={listening ? onFinish : status === 'idle' ? onStart : undefined}
      >
        {listening ? <SquareIcon className="animate-pulse" /> : status === 'transcribing' ? <LoaderCircleIcon className="animate-spin" /> : <MicIcon className="size-5" />}
      </InputGroupButton>
      <span role="status" className="sr-only">{status !== 'idle' && text[status]}</span>
    </>
  );
}
