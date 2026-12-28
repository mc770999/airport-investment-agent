import Link from 'next/link';
import { CHAT_PATH } from '@/common/data/site-constants';
import messages from '@/common/messages/en.json';

export function SiteName() {
  return <Link href={CHAT_PATH} className="font-heading text-xl whitespace-nowrap sm:text-2xl">{messages.common.appName}</Link>;
}
