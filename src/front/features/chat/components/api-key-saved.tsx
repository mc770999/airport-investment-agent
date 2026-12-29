import { CheckIcon } from 'lucide-react';
import messages from '@/common/messages/en.json';
import { cn } from '@/front/lib/utils';
import { SURFACE } from '../constants';

export function ApiKeySaved({ providerName }: { providerName: string }) {
  return <p className={cn(SURFACE, 'flex w-fit items-center gap-2 text-sm text-muted-foreground')}><CheckIcon className="size-4" />{messages.chat.apiKey.saved.replace('{provider}', providerName)}</p>;
}
