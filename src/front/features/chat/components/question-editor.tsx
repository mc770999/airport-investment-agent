'use client';
import { type FormEvent, type KeyboardEvent, useState } from 'react';
import { containsApiKey } from '@/common/data/ai-providers';
import { questionSettings } from '@/common/data/config';
import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';
import { Textarea } from '@/front/components/ui/textarea';

const text = messages.chat.actions;

export function QuestionEditor({ question, onSend, onCancel }: { question: string; onSend: (question: string) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(question);
  const hasKey = containsApiKey(draft);

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (draft.trim() && !hasKey) onSend(draft.trim());
  };

  const useKeyboard = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') onCancel();
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
  };

  return (
    <form onSubmit={send} className="flex w-full flex-col gap-2 rounded-2xl border bg-card p-3">
      <Textarea autoFocus aria-label={text.editQuestion} maxLength={questionSettings.text.maxCharacters} className="text-base md:text-base" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={useKeyboard} />
      {hasKey && <p role="alert" className="text-sm">{messages.chat.keyNotSent}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>{text.cancel}</Button>
        <Button type="submit" disabled={!draft.trim() || hasKey}>{text.send}</Button>
      </div>
    </form>
  );
}
