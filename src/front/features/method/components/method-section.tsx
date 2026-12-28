import type { ReactNode } from 'react';

export function MethodSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t py-12 sm:py-16">
      <h2 className="mb-8 text-4xl leading-none tracking-tight sm:text-5xl">{title}</h2>
      {children}
    </section>
  );
}
