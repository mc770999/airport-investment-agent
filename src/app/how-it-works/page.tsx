import type { Metadata } from 'next';
import messages from '@/common/messages/en.json';
import { ExampleQuestions } from '@/front/features/chat/public';
import { MethodChecks, MethodIntro, MethodList, MethodSection, MethodSources } from '@/front/features/method/public';

const { title, sections, assumptions, limits } = messages.method;

export const metadata: Metadata = { title };

export default function HowItWorksPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5">
      <MethodIntro />
      <MethodSection title={sections.questions}><ExampleQuestions /></MethodSection>
      <MethodSection title={sections.checks}><MethodChecks /></MethodSection>
      <MethodSection title={sections.sources}><MethodSources /></MethodSection>
      <MethodSection title={sections.assumptions}><MethodList items={assumptions} /></MethodSection>
      <MethodSection title={sections.limits}><MethodList items={limits} /></MethodSection>
    </main>
  );
}
