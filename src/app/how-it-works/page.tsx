import type { Metadata } from 'next';
import messages from '@/common/messages/en.json';
import { MethodIntro, MethodList, MethodSection, MethodSources, ScoringTable } from '@/front/features/method/public';
import { getScoringRules } from '@/server/modules/airports/action';

const { title, sections, score, weights, limits } = messages.method;

export const metadata: Metadata = { title };

export default async function HowItWorksPage() {
  const rules = await getScoringRules();

  return (
    <main className="mx-auto w-full max-w-6xl px-5">
      <MethodIntro />
      <MethodSection title={sections.score}>
        {rules.ok ? <ScoringTable rules={rules.data} /> : <p role="alert" className="mb-8 text-destructive">{messages.errors[rules.code]}</p>}
        <MethodList items={score} />
      </MethodSection>
      <MethodSection title={sections.weights}><MethodList items={weights} /></MethodSection>
      <MethodSection title={sections.sources}><MethodSources /></MethodSection>
      <MethodSection title={sections.limits}><MethodList items={limits} /></MethodSection>
    </main>
  );
}
