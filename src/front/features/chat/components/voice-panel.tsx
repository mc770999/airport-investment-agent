import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';
import { VoiceLines } from './voice-lines';
import { VoiceTime } from './voice-time';

export function VoicePanel({ note, readVoice, onCancel }: { note: string; readVoice: () => number; onCancel: () => void }) {
  return (
    <div className="absolute inset-x-0 bottom-full mb-2 grid gap-2 rounded-2xl bg-background px-5 py-3 text-start text-sm">
      <div className="flex items-center gap-3">
        <VoiceLines readVoice={readVoice} />
        <VoiceTime />
      </div>
      <div className="flex items-center gap-3">
        <p role="status" className="min-w-0 flex-1 text-muted-foreground">{note}</p>
        <Button variant="outline" className="h-11 rounded-full px-4" onClick={onCancel}>{messages.chat.voice.cancel}</Button>
      </div>
    </div>
  );
}
