'use client';
import { ChatInput } from '@/front/features/chat/public';
import { useHero } from '@/front/features/hero/public';

export function QuestionBox() {
  const { question, textLeaving, still } = useHero();
  return <ChatInput example={still ? undefined : question} exampleLeaving={!still && textLeaving} />;
}
