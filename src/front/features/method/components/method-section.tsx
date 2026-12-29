import type { ReactNode } from 'react';

export function MethodSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-16 border-t py-12 sm:py-16">
      <h2 id={`${id}-title`} className="mb-8 text-4xl leading-none tracking-tight sm:text-5xl">{title}</h2>
      {children}
    </section>
  );
}
