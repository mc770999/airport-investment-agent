'use client';
import Link from 'next/link';
import { HOME_PATH } from '@/common/data/site-constants';
import messages from '@/common/messages/en.json';
import { useGoHome } from '../hooks/use-go-home';

export function SiteName() {
  return <Link href={HOME_PATH} onClick={useGoHome()} className="px-2 pt-2 pb-1 font-heading text-2xl whitespace-nowrap">{messages.common.appName}</Link>;
}
