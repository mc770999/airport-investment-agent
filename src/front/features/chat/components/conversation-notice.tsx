'use client';
import Link from 'next/link';
import { siteSettings } from '@/common/data/config';
import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';
import { useConversations } from '../hooks/use-conversations';
import { BottomFade } from './bottom-fade';
import { AfterFirstQuestion } from './chat';

export function ConversationNotice() {
  const { failure, startNew } = useConversations();

  return (
    <div role="status" data-notice className="ask-bar text-start">
      <AfterFirstQuestion><BottomFade /></AfterFirstQuestion>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white px-6 py-4">
        <p className="min-w-48 flex-1">{failure ? messages.errors[failure] : messages.chat.readOnly}</p>
        <Button size="lg" nativeButton={false} render={<Link href={siteSettings.chat.path} />} onClick={startNew}>{messages.chat.newConversation}</Button>
      </div>
    </div>
  );
}
