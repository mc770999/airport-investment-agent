'use client';
import { type FormEvent, useState } from 'react';
import { containsApiKey } from '@/common/data/ai-providers';
import { questionSettings } from '@/common/data/config';
import messages from '@/common/messages/en.json';
import type { ChoicesResult } from '@/common/types/tool-result';
import { Button } from '@/front/components/ui/button';
import { Textarea } from '@/front/components/ui/textarea';
import { useConversations } from '../hooks/use-conversations';
import { sendOnEnter } from '../utils';

export function ChoicesCard({ title, choices, openChoice, canChoose }: ChoicesResult & { canChoose: boolean }) {
  const { ask } = useConversations();
  const [answer, setAnswer] = useState('');
  const hasKey = containsApiKey(answer);

  const sendAnswer = (e: FormEvent) => {
    e.preventDefault();
    if (canChoose && answer.trim() && !hasKey) ask(answer.trim());
  };

  return (
    <section aria-label={title} className="grid w-full max-w-xl grid-cols-1 gap-4 surface rounded-3xl border bg-card p-5 wrap-anywhere">
      <h2 className="text-2xl leading-tight">{title}</h2>
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => <Button key={choice} variant="outline" className="h-auto min-h-11 max-w-full shrink rounded-3xl px-4 py-2 text-start text-base whitespace-normal" disabled={!canChoose} onClick={() => ask(choice)}>{choice}</Button>)}
      </div>
      {openChoice && canChoose && (
        <form onSubmit={sendAnswer} className="flex items-end gap-2">
          <Textarea rows={1} aria-label={openChoice} placeholder={openChoice} autoComplete="off" maxLength={questionSettings.text.maxCharacters} className="max-h-40 min-h-11 min-w-0 flex-1 resize-none py-2.25 md:py-2.75" value={answer} onChange={(e) => setAnswer(e.target.value)} onKeyDown={sendOnEnter} />
          <Button type="submit" className="h-11 px-5" disabled={!answer.trim() || hasKey}>{messages.chat.actions.send}</Button>
        </form>
      )}
      {hasKey && <p role="alert" className="text-sm">{messages.chat.keyNotSent}</p>}
    </section>
  );
}
