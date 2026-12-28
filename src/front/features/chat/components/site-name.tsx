'use client';
import Link from 'next/link';
import { siteSettings } from '@/common/data/config';
import messages from '@/common/messages/en.json';
import { useGoHome } from '../hooks/use-go-home';

export function SiteName() {
  return <Link href={siteSettings.home.path} onClick={useGoHome()} className="px-2 pt-2 pb-1 font-heading text-2xl whitespace-nowrap">{messages.common.appName}</Link>;
}
