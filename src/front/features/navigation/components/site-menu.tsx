'use client';
import { MenuIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/front/components/ui/dropdown-menu';
import { TABS } from '../constants';

export function SiteMenu() {
  const pathname = usePathname();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-lg" aria-label={messages.common.menu} className="ms-auto md:hidden transition-[opacity,visibility] duration-500 in-data-conversation:invisible in-data-conversation:opacity-0" />}><MenuIcon /></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {TABS.map(({ href, label }) => (
          <DropdownMenuItem key={href} className="py-2 text-base aria-[current=page]:font-medium" render={<Link href={href} aria-current={pathname === href ? 'page' : undefined} />}>{label}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
