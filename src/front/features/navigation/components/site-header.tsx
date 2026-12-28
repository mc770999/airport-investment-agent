import type { ReactNode } from 'react';

export function SiteHeader({ children }: { children: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 -mb-16 flex h-16 shrink-0 items-center gap-2 bg-background/50 px-4 backdrop-blur-lg">
      {children}
    </header>
  );
}
