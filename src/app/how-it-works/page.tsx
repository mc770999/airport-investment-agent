import type { Metadata } from 'next';
import { ExampleQuestions } from '@/front/features/chat/public';
import { ASSUMPTIONS, LIMITS, MethodChecks, MethodIntro, MethodList, MethodSection, MethodSources } from '@/front/features/method/public';

export const metadata: Metadata = { title: 'How it works' };

export default function HowItWorksPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5">
      <MethodIntro />
      <MethodSection title="What you can ask"><ExampleQuestions /></MethodSection>
      <MethodSection title="Three checks for an expansion"><MethodChecks /></MethodSection>
      <MethodSection title="Where the data comes from"><MethodSources /></MethodSection>
      <MethodSection title="What it assumes"><MethodList items={ASSUMPTIONS} /></MethodSection>
      <MethodSection title="What it cannot tell you"><MethodList items={LIMITS} /></MethodSection>
    </main>
  );
}
