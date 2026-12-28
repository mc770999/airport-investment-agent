import { DownloadIcon, FileTextIcon } from 'lucide-react';
import messages from '@/common/messages/en.json';
import type { FileResult } from '@/common/schemas/tool-result-schema';
import { Button } from '@/front/components/ui/button';
import { useAction } from '@/front/core/actions/use-action';
import { openFile } from '@/server/modules/conversations/action';
import { useConversations } from '../hooks/use-conversations';

export function FileCard({ messageId, storedName, name, details }: FileResult) {
  const { conversationId } = useConversations();
  const { run: download, pending, error } = useAction(openFile, (url) => window.location.assign(url));

  return (
    <div className="flex w-full max-w-md min-w-0 flex-col gap-2">
      <div className="flex items-center gap-3 rounded-3xl bg-background p-3 ps-5">
        <FileTextIcon className="size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="truncate">{name}</p>
          <p className="text-sm text-muted-foreground">{details}</p>
        </div>
        <Button variant="ghost" size="icon" className="size-11 rounded-full" disabled={pending} aria-label={messages.tools.download.replace('{name}', name)} onClick={() => void download({ id: conversationId, messageId, storedName })}><DownloadIcon /></Button>
      </div>
      <p role="alert" className="text-sm text-destructive empty:hidden">{error}</p>
    </div>
  );
}
