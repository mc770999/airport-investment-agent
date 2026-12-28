'use client';
import { ArrowUpIcon, SquareIcon } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { AI_PROVIDER } from '@/common/data/ai-provider';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/front/components/ui/input-group';
import { useAirportChat } from './chat';

export function ChatInput() {
  const { sendMessage, status, stop } = useAirportChat();
  const [question, setQuestion] = useState('');
  const [keyBlocked, setKeyBlocked] = useState(false);
  const answering = status === 'submitted' || status === 'streaming';

  const ask = (e: FormEvent) => {
    e.preventDefault();
    if (!question.trim() || answering) return;
    if (AI_PROVIDER.keyPattern.test(question)) {
      setQuestion('');
      setKeyBlocked(true);
      return;
    }
    void sendMessage({ text: question.trim() });
    setQuestion('');
  };

  return (
    <form onSubmit={ask} className="relative col-start-1 row-start-2 w-full max-w-2xl">
      <InputGroup className="h-16 rounded-full border-transparent! bg-white ps-4 pe-2 ring-0!">
        <InputGroupInput
          aria-label="Your question"
          autoComplete="off"
          className="h-full text-base focus:placeholder:text-transparent md:text-lg"
          placeholder="Ask about an airport or region"
          value={question}
          onChange={(e) => { setQuestion(e.target.value); setKeyBlocked(false); }}
        />
        <InputGroupAddon align="inline-end">
          {answering ? (
            <InputGroupButton key="stop" variant="default" className="size-11 rounded-full" aria-label="Stop" onClick={() => void stop()}><SquareIcon /></InputGroupButton>
          ) : (
            <InputGroupButton key="ask" type="submit" variant="default" className="size-11 rounded-full" aria-label="Ask"><ArrowUpIcon className="size-5" /></InputGroupButton>
          )}
        </InputGroupAddon>
      </InputGroup>
      {keyBlocked && <p role="alert" className="absolute inset-x-0 bottom-full mb-2 rounded-2xl bg-background px-5 py-3 text-start text-sm">That looks like a key, so it was not sent. To save it, open the side panel and choose “API key”.</p>}
    </form>
  );
}
