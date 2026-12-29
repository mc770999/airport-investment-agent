import type { Metadata } from 'next';
import type { ActionResult } from '@/common/errors/action-result';
import { dayOf, monthOf } from '@/common/lib/date-text';
import { fillText } from '@/common/lib/fill-text';
import { count } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import { MethodIntro, MethodNav, MethodQuestion, MethodSection, MethodSources, ScoringTable, SOURCE_GROUPS } from '@/front/features/method/public';
import { getDataPeriods, getLongFlightSettings, getMethodSettings, getScoringRules, getVeryFullSettings } from '@/server/modules/airports/action';

const { title, questions, sourcesTitle, sourcesNote, sourceMonths, loadedAgain, loaded, sources, closureText } = messages.method;
const { typesInText } = messages.tools.longFlightShare;

export const metadata: Metadata = { title };
export const dynamic = 'force-dynamic';

type Values = Record<string, string | number>;

function filled(text: (typeof questions)['expansion'], values: Values) {
  const one = (template: string) => fillText(template, values);
  const all = (templates: string[]) => templates.map(one);
  return {
    question: one(text.question), shows: one(text.shows), steps: all(text.steps), real: all(text.real), estimates: all(text.estimates),
    choices: all(text.choices), change: all(text.change), example: one(text.example), cannot: all(text.cannot),
  };
}

type Part = string | { text: string; href: string };

const withLinks = (template: string, links: Record<string, Part[]>): Part[] => template.split(/\{(\w+)\}/).flatMap((piece, i) => (i % 2 ? links[piece] : [piece]));

function Failures({ results }: { results: ActionResult<unknown>[] }) {
  const codes = new Set(results.flatMap((result) => (result.ok ? [] : [result.code])));
  return [...codes].map((code) => <p key={code} role="alert" className="mb-8 text-destructive">{messages.errors[code]}</p>);
}

export default async function HowItWorksPage() {
  const [rules, longFlight, veryFull, method, periods] = await Promise.all([getScoringRules(), getLongFlightSettings(), getVeryFullSettings(), getMethodSettings(), getDataPeriods()]);

  const closures = method.ok ? method.data.closures.map((closure) => ({ ...closure, text: fillText(closureText, { airport: closure.airport, from: dayOf(closure.from), until: dayOf(closure.until) }) })) : [];
  const whenLoaded = { byHand: loaded.byHand, weekly: method.ok ? fillText(loaded.weekly, { months: method.data.trafficRereadMonths }) : undefined };
  const closureNews = closures.flatMap((closure) => withLinks(sources.closure.text, {
    airport: [closure.airport],
    news: closure.sources.flatMap((href, i) => [i ? ', ' : '', { text: new URL(href).hostname.replace('www.', ''), href }]),
  }));
  const sourceGroups = SOURCE_GROUPS.map((group) => ({
    ...group,
    sources: group.sources.map((source) => {
      const period = 'period' in source && periods.ok ? periods.data[source.period] : undefined;
      const months = period && fillText(sourceMonths, { from: monthOf(period.firstMonth), until: monthOf(period.newestMonth) });
      const when = whenLoaded[source.loaded];
      const links = Object.fromEntries(Object.entries(source.links).map(([key, link]) => [key, [link]]));
      return {
        ...source,
        sentence: withLinks(source.sentence, { ...links, closure: closureNews }),
        line: [months, when && fillText(loadedAgain, { when })].filter(Boolean).join(' '),
      };
    }),
  }));

  return (
    <main className="mx-auto w-full max-w-6xl px-5">
      <MethodIntro />
      <MethodNav links={[...Object.entries(questions).map(([id, question]) => ({ id, title: question.title })), { id: 'sources', title: sourcesTitle }]} />

      <MethodSection id="expansion" title={questions.expansion.title}>
        {rules.ok && method.ok ? (
          <MethodQuestion
            text={filled(questions.expansion, {
              months: method.data.monthsInPeriod, years: method.data.expansion.comparedYears, closePoints: method.data.expansion.closeBelowPoints,
              fewGates: method.data.expansion.fewGates, extraGates: method.data.expansion.extraGates,
            })}
            table={<ScoringTable rules={rules.data} />}
          />
        ) : <Failures results={[rules, method]} />}
      </MethodSection>

      <MethodSection id="congestion" title={questions.congestion.title}>
        {method.ok ? (
          <MethodQuestion
            text={filled(questions.congestion, {
              months: method.data.monthsInPeriod, quiet: method.data.congestion.quietPercentile, feet: count(method.data.congestion.minRunwayFeet),
              same: method.data.congestion.sameBelowPercent, closePoints: method.data.congestion.closeBelowPoints, coverage: method.data.congestion.warnBelowPercent,
            })}
            table={<ScoringTable rules={method.data.congestion.rules} />}
          />
        ) : <Failures results={[method]} />}
      </MethodSection>

      <MethodSection id="longFlights" title={questions.longFlights.title}>
        {longFlight.ok && method.ok ? (
          <MethodQuestion
            text={filled(questions.longFlights, {
              months: method.data.monthsInPeriod, speed: count(longFlight.data.milesPerHour), miles: count(longFlight.data.ourRules.minMiles),
              flights: typesInText[longFlight.data.ourRules.flights], minMiles: count(longFlight.data.minMiles), maxMiles: count(longFlight.data.maxMiles),
              comparedMiles: count(method.data.longFlight.comparedMiles), destinations: method.data.longFlight.namedDestinations,
            })}
          />
        ) : <Failures results={[longFlight, method]} />}
      </MethodSection>

      <MethodSection id="unmetDemand" title={questions.unmetDemand.title}>
        {veryFull.ok && method.ok ? (
          <MethodQuestion
            text={filled(questions.unmetDemand, {
              months: method.data.monthsInPeriod, veryFull: veryFull.data.ourPercent, minPercent: veryFull.data.minPercent, maxPercent: veryFull.data.maxPercent,
              low: method.data.unmetDemand.lowSpreadPercent, high: method.data.unmetDemand.highSpreadPercent, cap: method.data.unmetDemand.maxFilledPercent,
              minFlights: method.data.unmetDemand.minMonthlyFlights, same: method.data.unmetDemand.sameBelowPercent,
              largeRoute: count(method.data.unmetDemand.largeRoutePassengers), largeAirport: count(method.data.unmetDemand.largeAirportPassengers),
              nearbyMiles: count(method.data.unmetDemand.nearbyMiles), nearbyPassengers: count(method.data.unmetDemand.nearbyPassengers),
              shownRoutes: method.data.unmetDemand.shownRoutes, closures: closures.map((closure) => closure.text).join('; '),
            })}
          />
        ) : <Failures results={[veryFull, method]} />}
      </MethodSection>

      <MethodSection id="sources" title={sourcesTitle}>
        <p className="mb-8 max-w-3xl text-xl sm:text-2xl">{sourcesNote}</p>
        <Failures results={[periods, method]} />
        <MethodSources groups={sourceGroups} />
      </MethodSection>
    </main>
  );
}
