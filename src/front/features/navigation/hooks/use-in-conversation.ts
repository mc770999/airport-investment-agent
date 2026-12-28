import { usePathname, useSearchParams } from 'next/navigation';
import { siteSettings } from '@/common/data/config';

export function useInConversation() {
  const hasConversation = useSearchParams().has('c');
  return usePathname() === siteSettings.chat.path && hasConversation;
}
