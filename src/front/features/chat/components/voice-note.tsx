import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';

export function VoiceNote({ text, onCancel }: { text: string; onCancel: () => void }) {
  return (
    <div role="status" className="absolute inset-x-0 bottom-full mb-2 flex items-center gap-3 rounded-2xl bg-background px-5 py-3 text-start text-sm">
      <p className="min-w-0 flex-1">{text}</p>
      <Button variant="outline" className="h-11 rounded-full px-4" onClick={onCancel}>{messages.chat.voice.cancel}</Button>
    </div>
  );
}
