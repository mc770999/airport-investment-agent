'use client';
import { ArrowUpRightIcon } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { siteSettings } from '@/common/data/config';
import { EXAMPLE_QUESTIONS } from '../constants';
import { useConversations } from '../hooks/use-conversations';

export function ExampleQuestions() {
  const { askInNewConversation } = useConversations();

  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {EXAMPLE_QUESTIONS.map(({ photo, question, measure }) => (
        <li key={question}>
          <Link href={siteSettings.chat.path} onClick={() => askInNewConversation(question)} className="group flex h-full flex-col gap-3">
            <span className="relative block aspect-4/3 overflow-hidden rounded-lg lg:aspect-4/5">
              <Image src={photo} alt="" fill placeholder="blur" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover transition-[scale] duration-1000 ease-out group-hover:scale-105" />
              <span className="absolute end-3 bottom-3 grid size-9 place-items-center rounded-full bg-background"><ArrowUpRightIcon className="size-4" /></span>
            </span>
            <span className="font-heading text-2xl leading-tight">{question}</span>
            <span className="text-sm text-muted-foreground">{measure}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
