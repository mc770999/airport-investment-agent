'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { TABS } from '../constants';

export function SiteTabs() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="ms-6 hidden gap-1 md:flex">
      {TABS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? 'page' : undefined}
          className="rounded-full px-3.5 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:bg-foreground/8 aria-[current=page]:text-foreground"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
