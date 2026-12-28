'use client';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { type ComponentProps, useRef } from 'react';
import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';
import { useCopy } from '../hooks/use-copy';

const text = messages.chat.actions;
const LANGUAGE = /language-(\S+)/;

export function CodeBlock({ children }: ComponentProps<'pre'>) {
  const { copied, copy } = useCopy();
  const code = useRef<HTMLPreElement>(null);
  const className = typeof children === 'object' && children && 'props' in children ? String((children.props as { className?: string }).className) : '';

  return (
    <figure className="overflow-hidden rounded-2xl border bg-background/80">
      <figcaption className="flex h-10 items-center justify-between border-b ps-4 pe-2 text-xs text-muted-foreground">
        <span>{LANGUAGE.exec(className)?.[1] ?? messages.chat.code}</span>
        <Button variant="ghost" size="xs" className="text-muted-foreground" onClick={() => void copy(code.current?.textContent ?? '')}>{copied ? <CheckIcon /> : <CopyIcon />}{copied ? text.copied : text.copy}</Button>
      </figcaption>
      <pre ref={code} className="slim-scroll overflow-x-auto p-4 text-sm leading-relaxed">{children}</pre>
    </figure>
  );
}
