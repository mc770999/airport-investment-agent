import { CheckIcon } from 'lucide-react';

export function ApiKeySaved({ providerName }: { providerName: string }) {
  return <p className="flex items-center gap-2 text-sm text-muted-foreground"><CheckIcon className="size-4" />{providerName} key added. The AI cannot see it.</p>;
}
