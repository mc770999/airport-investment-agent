import { usePathname, useSearchParams } from 'next/navigation';
import { CHAT_PATH } from '@/common/data/site-constants';

export function useInConversation() {
  const hasConversation = useSearchParams().has('c');
  return usePathname() === CHAT_PATH && hasConversation;
}
