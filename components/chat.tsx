'use client';
import { useChat } from '@ai-sdk/react';
import { type FormEvent, useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { AirportMessage } from '@/lib/agent';

export function Chat() {
  const [input, setInput] = useState('');
  const { messages, sendMessage, status, error, stop } = useChat<AirportMessage>();
  const busy = status === 'submitted' || status === 'streaming';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || busy) return;
    void sendMessage({ text: input.trim() });
    setInput('');
  };

  return (
    <div className="app">
      <h1>Airport Investment Agent</h1>
      <main aria-live="polite">
        {messages.map((m) => (
          <article key={m.id} className={m.role}>
            {m.parts.map((p, i) => p.type === 'text' &&
              (m.role === 'user' ? <p key={i}>{p.text}</p> : <Markdown key={i} remarkPlugins={[remarkGfm]}>{p.text}</Markdown>))}
          </article>
        ))}
        {status === 'submitted' && <p role="status">Thinking…</p>}
        {error && <p className="error" role="alert">{error.message}</p>}
      </main>
      <form onSubmit={submit}>
        <input aria-label="Your question" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about an airport or region" />
        {busy ? <button type="button" onClick={() => void stop()}>Stop</button> : <button type="submit" disabled={!input.trim()}>Ask</button>}
      </form>
    </div>
  );
}
