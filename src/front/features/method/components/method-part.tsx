import type { ReactNode } from 'react';

export function MethodPart({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-3 border-t py-6 md:grid-cols-3">
      <h3 className="text-2xl leading-none">{title}</h3>
      <div className="max-w-2xl md:col-span-2">{children}</div>
    </div>
  );
}
