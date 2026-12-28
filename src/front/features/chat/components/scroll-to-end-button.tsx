import { ArrowDownIcon } from 'lucide-react';
import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';

export function ScrollToEndButton({ onClick }: { onClick: () => void }) {
  return <Button variant="secondary" size="icon" className="sticky bottom-28 z-1 -mt-8 self-center rounded-full border-border bg-background" aria-label={messages.chat.scrollToEnd} onClick={onClick}><ArrowDownIcon /></Button>;
}
