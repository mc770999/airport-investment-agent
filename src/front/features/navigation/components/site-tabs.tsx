'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import messages from '@/common/messages/en.json';
import { TABS } from '../constants';

export function SiteTabs() {
  const pathname = usePathname();

  return (
    <nav aria-label={messages.common.mainNavigation} className="ms-2 hidden gap-1 md:flex transition-[opacity,visibility] duration-500 in-data-conversation:invisible in-data-conversation:opacity-0">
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
