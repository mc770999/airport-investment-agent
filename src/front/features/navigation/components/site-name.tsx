import Link from 'next/link';
import { APP_NAME, CHAT_PATH } from '@/common/data/site-constants';

export function SiteName() {
  return <Link href={CHAT_PATH} className="font-heading text-xl whitespace-nowrap sm:text-2xl">{APP_NAME}</Link>;
}
