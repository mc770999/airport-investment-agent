'use client';
import { PlaneIcon, SquareIcon } from 'lucide-react';
import { type FormEvent, type KeyboardEvent, useRef, useState } from 'react';
import { containsApiKey } from '@/common/data/ai-providers';
import { questionSettings } from '@/common/data/config';
import messages from '@/common/messages/en.json';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from '@/front/components/ui/input-group';
import { cn } from '@/front/lib/utils';
import { useConversations } from '../hooks/use-conversations';
import { useVoiceQuestion } from '../hooks/use-voice-question';
import { ModelPicker } from './model-picker';
import { VoiceButton } from './voice-button';
import { VoicePanel } from './voice-panel';

export function ChatInput({ example, exampleLeaving = false }: { example?: string; exampleLeaving?: boolean }) {
  const { ai, ask, answering, chat: { stop } } = useConversations();
  const input = useRef<HTMLTextAreaElement>(null);
  const [question, setQuestion] = useState('');
  const [keyBlocked, setKeyBlocked] = useState(false);

  const voice = useVoiceQuestion((spoken) => {
    setQuestion((typed) => [typed.trim(), spoken].filter(Boolean).join(' ').slice(0, questionSettings.text.maxCharacters));
    input.current?.focus();
  });
  const notice = keyBlocked ? messages.chat.keyNotSent : voice.error;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const exampleShown = document.activeElement !== input.current;
    const asked = question.trim() || (exampleShown && example);
    if (!asked || answering || voice.status !== 'idle') return;
    if (containsApiKey(asked)) {
      setQuestion('');
      setKeyBlocked(true);
      return;
    }
    ask(asked);
    setQuestion('');
  };

  const sendOnEnter = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    e.currentTarget.form?.requestSubmit();
  };

  return (
    <form onSubmit={submit} className="ask-bar">
      <InputGroup className="slim-scroll grid max-h-40 scroll-py-4 grid-cols-[1fr_auto] overflow-x-hidden overflow-y-auto rounded-4xl border-transparent! bg-white ps-4 pe-1 shadow-[0_2px_24px_rgb(0_0_0/0.12)] ring-0! md:max-h-44">
        <InputGroupTextarea
          ref={input}
          aria-label={messages.chat.yourQuestion}
          autoComplete="off"
          rows={1}
          maxLength={questionSettings.text.maxCharacters}
          className={cn('min-h-15.5 overflow-hidden py-4.75 text-base placeholder:truncate placeholder:transition-opacity placeholder:duration-900 placeholder:ease-in-out focus:placeholder:text-transparent md:py-4.25 md:text-lg', exampleLeaving && 'placeholder:opacity-0')}
          placeholder={voice.status === 'idle' ? example ?? messages.chat.questionPlaceholder : messages.chat.voice[voice.status]}
          value={question}
          onKeyDown={sendOnEnter}
          onChange={(e) => { setQuestion(e.target.value); setKeyBlocked(false); voice.clearError(); }}
        />
        <InputGroupAddon align="inline-end" className="sticky bottom-0 h-15.5 self-end">
          <ModelPicker />
          {ai.setup?.voiceNote && <VoiceButton status={voice.status} onStart={voice.start} onFinish={voice.finish} />}
          {answering ? (
            <InputGroupButton key="stop" variant="default" className="size-11 rounded-full" aria-label={messages.chat.stop} onClick={() => void stop()}><SquareIcon /></InputGroupButton>
          ) : (
            <InputGroupButton key="ask" type="submit" variant="default" aria-disabled={voice.status !== 'idle'} className="size-11 rounded-full aria-disabled:opacity-50" aria-label={messages.chat.ask}><PlaneIcon className="size-5 -rotate-45" /></InputGroupButton>
          )}
        </InputGroupAddon>
      </InputGroup>
      {ai.setup?.voiceNote && voice.readVoice && <VoicePanel note={ai.setup.voiceNote} readVoice={voice.readVoice} onCancel={voice.cancel} />}
      {notice && <p role="alert" className="absolute inset-x-0 bottom-full mb-2 rounded-2xl bg-background px-5 py-3 text-start text-sm">{notice}</p>}
    </form>
  );
}
