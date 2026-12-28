'use client';
import { ArrowUpIcon, SquareIcon } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/front/components/ui/input-group';
import { useAirportChat } from './chat';

export function ChatInput({ autoFocus = false }: { autoFocus?: boolean }) {
  const { sendMessage, status, stop } = useAirportChat();
  const [question, setQuestion] = useState('');
  const answering = status === 'submitted' || status === 'streaming';

  const ask = (e: FormEvent) => {
    e.preventDefault();
    if (!question.trim() || answering) return;
    void sendMessage({ text: question.trim() });
    setQuestion('');
  };

  return (
    <form onSubmit={ask} className="w-full max-w-2xl">
      <InputGroup className="h-16 rounded-full border-transparent bg-white ps-4 pe-2 text-foreground shadow-xl">
        <InputGroupInput
          aria-label="Your question"
          autoComplete="off"
          autoFocus={autoFocus}
          className="h-full text-base md:text-lg"
          placeholder="Ask about an airport or region"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <InputGroupAddon align="inline-end">
          {answering ? (
            <InputGroupButton key="stop" variant="default" className="size-11 rounded-full" aria-label="Stop" onClick={() => void stop()}><SquareIcon /></InputGroupButton>
          ) : (
            <InputGroupButton key="ask" type="submit" variant="default" className="size-11 rounded-full" aria-label="Ask"><ArrowUpIcon className="size-5" /></InputGroupButton>
          )}
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
