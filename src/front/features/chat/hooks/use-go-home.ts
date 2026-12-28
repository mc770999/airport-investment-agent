import { useSidebar } from '@/front/components/ui/sidebar';
import { useConversations } from './use-conversations';

export function useGoHome() {
  const { startNew } = useConversations();
  const { setOpen, setOpenMobile } = useSidebar();

  return () => {
    startNew();
    setOpen(false);
    setOpenMobile(false);
  };
}
