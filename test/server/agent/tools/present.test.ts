import { expect, test, vi } from 'vitest';
import type { Candidate } from '@/server/modules/airports/public';
import { presentAirports } from '@/server/agent/tools/present-airports';
import { presentCandidates } from '@/server/agent/tools/present-candidates';
import { presentCongestion } from '@/server/agent/tools/present-congestion';
import { presentLongHaul } from '@/server/agent/tools/present-long-haul';
import { presentUnmetDemand } from '@/server/agent/tools/present-unmet-demand';

vi.mock('@/server/db', () => ({ db: {} }));

const found = (total: number, listed: number) => ({
  total, searchedFor: 'CA', airports: Array.from({ length: listed }, (_, i) => ({ name: `N${i}`, code: `C${i}`, city: 'City, CA', cityArea: 'Area' })),
});

test('airports found are counted in words', () => {
  expect(presentAirports(found(0, 0)).summary).toBe('No open airport found for CA.');
  expect(presentAirports(found(1, 1)).summary).toBe('One airport found for CA.');
  expect(presentAirports(found(2, 2)).summary).toBe('2 airports found for CA.');
  expect(presentAirports(found(60, 2)).summary).toBe('60 airports found for CA. The first 2 are shown, ordered by city.');
});

const candidate = (code: string, verdict: Candidate['verdict'], given: Partial<Candidate> = {}): Candidate => ({
  code, name: code, city: `${code} City, MA`, region: 'New England', sizeGroup: 'small', passengers: 1_234_567, addedPassengers: 100_000, growth: 3, recentChange: 1.25, seatsFilled: 70,
  normal: { growth: 2, recentChange: 0, seatsFilled: 75 }, verdict, closeCall: false, checks: { demand: 'fail', gates: 'noData', finances: 'noData' }, ...given,
});
const ranking = (candidates: Candidate[], given: Partial<Parameters<typeof presentCandidates>[0]> = {}): Parameters<typeof presentCandidates>[0] => ({
  candidates, total: candidates.length, dataUntil: '2026-08-31', minPassengers: 250_000, rankBy: 'addedPassengers', unclear: [], notFound: [], unjudged: [], tooSmall: [], ...given,
});

test('the candidates summary says who is strong and who is possible', () => {
  const summary = (candidates: Candidate[]) => presentCandidates(ranking(candidates)).summary;
  expect(summary([candidate('AAA', 'strong'), candidate('BBB', 'weak')])).toBe('Strong: AAA City, MA (AAA).');
  expect(summary([candidate('AAA', 'strong'), candidate('BBB', 'possible')])).toBe('Strong: AAA City, MA (AAA). Possible: BBB City, MA (BBB).');
  expect(summary([candidate('AAA', 'possible')])).toBe('No airport is a strong candidate yet, because none passes all three checks. Possible: AAA City, MA (AAA).');
  expect(summary([candidate('AAA', 'weak')])).toBe('No airport is a strong candidate yet, because none passes all three checks. None of them shows clear demand.');
  expect(presentCandidates(ranking([candidate('AAA', 'strong')], { total: 20 })).summary).toBe('Strong: AAA City, MA (AAA). The first 1 of 20 airports are shown.');
});

test('airports that were not judged are named', () => {
  const given = { unjudged: [{ code: 'NOF', city: 'Nofore, CA', reason: 'noForecast' as const }, { code: 'NEW', city: 'Newtown, CA', reason: 'noHistory' as const }], tooSmall: ['Tiny'], notFound: ['Atlantis'] };
  const sentences = [
    'Nofore, CA (NOF): no FAA forecast for 2025 to 2035, so it was not judged.',
    'Newtown, CA (NEW): passenger or seat data for the last two years is missing, so it was not judged.',
  ];
  const tooSmall = 'Tiny: fewer than 250,000 boarding passengers a year, so it was not judged.';
  const notFound = 'Atlantis: no US airport with airline flights found under this name.';
  expect(presentCandidates(ranking([], given)).summary).toBe([...sentences, tooSmall, notFound].join(' '));
  expect(presentCandidates(ranking([candidate('AAA', 'weak')], given)).notes[0].items.slice(0, 4)).toEqual([notFound, ...sentences, tooSmall]);
  expect(presentCandidates(ranking([])).summary).toBe('No airport in our data matches this question.');
});

test('a candidate row says above or not above, and keeps finances as missing', () => {
  const [row] = presentCandidates(ranking([candidate('AAA', 'weak', { closeCall: true, gateUse: { gates: 24, daytimePlanes: 5 } })])).rows;
  expect(row.cells).toEqual(['1,234,567', '100,000', '3.00%', '+1.3%', '70.0%', 'Fail', 'No data', 'No data']);
  expect(row.reasons).toEqual([
    'Growth of 3.00% a year is above the 2.00% normal for its size, and 70.0% of seats filled is not above the normal 75.0%.',
    'In the daytime, planes on short stops fill up to 5 of 24 gates.',
    'Finances have not been checked.',
    'This is close to the cutoff, so a small data update could change it.',
  ]);
});

type Comparison = Parameters<typeof presentCongestion>[0];
const congested = (code: string, score: number) => ({
  code, city: code, score, level: 'medium' as const, extraTaxi: 4, lateShare: 20, airTrafficDelay: 2.5, coverage: 60, places: { extraTaxi: 50, lateShare: 60, airTrafficDelay: 70 },
});
const comparison = (scores: number[], given: Partial<Comparison> = {}): Comparison => ({
  airports: scores.map((score, i) => congested(['AAA', 'BBB', 'CCC', 'DDD'][i], score)), comparedWith: 300, dataUntil: '2026-08-31', unclear: [], notFound: [], noDelayData: [], notCompared: [], ...given,
});

test('the congestion summary never ranks tied airports', () => {
  const summary = (scores: number[]) => presentCongestion(comparison(scores)).summary;
  expect(summary([60])).toBe('AAA (AAA) has a congestion level of Medium, with a score of 60 out of 100.');
  expect(summary([60, 51])).toBe('AAA (AAA) and BBB (BBB) are about equally congested: 60 and 51 out of 100.');
  expect(summary([60, 50])).toBe('AAA (AAA) is more congested than BBB (BBB): 60 against 50 out of 100.');
  expect(summary([60, 50, 40])).toBe('AAA (AAA) is the most congested, with 60 out of 100, followed by BBB (BBB) with 50.');
  expect(summary([60, 60, 40])).toBe('AAA (AAA) and BBB (BBB) are about equally the most congested: 60 and 60 out of 100.');
  expect(summary([60, 55, 51])).toBe('AAA (AAA), BBB (BBB), and CCC (CCC) are about equally the most congested: 60, 55, and 51 out of 100.');
  expect(summary([60, 40, 40])).toBe('AAA (AAA) is the most congested, with 60 out of 100, followed by BBB (BBB) and CCC (CCC) with 40 each.');
});

test('airports without a score are explained', () => {
  const given = { noDelayData: ['TIN'], notCompared: [{ code: 'AAA', city: 'Alpha, CA' }] };
  const result = presentCongestion(comparison([], given));
  expect(result.summary).toBe('TIN: not enough delay data to measure it. Alpha, CA (AAA): no other airport has enough delay data to compare it with, so it has no score.');
  expect(result.rows).toEqual([]);
  expect(presentCongestion(comparison([60])).rows[0].reasons).toEqual([
    'Score 60. Planes queue 4.0 min before takeoff, more than at 50% of the other airports. 20.0% of flights leave 15 or more minutes late, more than at 60%. Air traffic control delays an arriving flight by 2.5 min on average, more than at 70%. The figures cover 60% of flights.',
  ]);
});

type LongHaul = Parameters<typeof presentLongHaul>[0];
const flights = (all: number, longHaul: number) => ({ flights: all, longHaul, ifShorter: longHaul, ifLonger: 0 });
const longHaul = (passenger: ReturnType<typeof flights>, cargo: ReturnType<typeof flights>): LongHaul => ({
  airports: [{ code: 'ANC', city: 'Anchorage, AK', passenger, cargo, all: flights(passenger.flights + cargo.flights, passenger.longHaul + cargo.longHaul), routes: [] }],
  miles: 3000, otherMiles: { shorter: 2500, longer: 3500 }, dataUntil: '2026-08-31', unclear: [], notFound: [],
});
const start = 'of flights leaving Anchorage, AK (ANC) are long haul, meaning 3,000 miles or more';

test('the long haul summary gives passenger and cargo shares apart', () => {
  expect(presentLongHaul(longHaul(flights(100, 10), flights(300, 150))).summary).toBe(`40.0% ${start}: 10.0% of passenger flights and 50.0% of cargo flights.`);
});

test('an airport without one kind of flight says so', () => {
  const noCargo = presentLongHaul(longHaul(flights(100, 10), flights(0, 0)));
  expect(noCargo.summary).toBe(`10.0% ${start}. It has no cargo flights.`);
  expect(noCargo.rows[2].reasons).toEqual(['There are no flights of this kind.']);
  expect(noCargo.rows[1].reasons).toEqual(['10 of 100 flights are long haul, 10.0%. From 2,500 miles it would be 10.0%, and from 3,500 miles 0.0%.']);
  expect(presentLongHaul(longHaul(flights(0, 0), flights(100, 20))).summary).toBe(`20.0% ${start}. It has no passenger flights.`);
});

type Unmet = Parameters<typeof presentUnmetDemand>[0];
const unmet = (filled: number, low: number, high: number): Unmet => ({
  unclear: [], notFound: [],
  estimate: {
    code: 'SFO', city: 'San Francisco, CA', dataUntil: '2026-08-31', filled, passengers: 1_000_000, departures: 100_000, turnedAway: { low, high },
    routes: [{ code: 'LAX', city: 'Los Angeles, CA', passengers: 9000, seats: 10_000, departures: 60, filled: 90, turnedAway: { low: low / 2, high: high / 2 } }], routeCount: 4,
    nearby: [], congestion: undefined, future: undefined,
  },
});

test('unmet demand gives its shares of passengers and its flights per day', () => {
  expect(presentUnmetDemand(unmet(85, 73_000, 219_000)).summary).toBe(
    'San Francisco, CA (SFO) turns away an estimated 73,000 to 220,000 passengers a year, between 7.3% and 21.9% of the passengers who fly today. That is about 20 to 60 more flights a day.',
  );
  expect(presentUnmetDemand(unmet(85, 73_000, 219_000)).notes[0].items[1]).toBe('The 1 tightest of 4 routes hold 50.0% of the estimate.');
});

test('many flights are called full only from 80% of seats filled', () => {
  const why = (filled: number) => presentUnmetDemand(unmet(filled, 73_000, 219_000)).notes[0].items[0];
  expect(why(80)).toBe('80.0% of the seats leaving San Francisco, CA (SFO) are filled on average, so many flights are full on busy days.');
  expect(why(79.9)).toBe('79.9% of the seats leaving San Francisco, CA (SFO) are filled on average. This is below 80%, so we cannot say that many flights are full.');
  expect(why(81)).toContain('so many flights are full');
});

test('almost nobody turned away is said in words', () => {
  const result = presentUnmetDemand(unmet(20, 0, 0.5));
  expect(result.summary).toBe('San Francisco, CA (SFO) turns away almost no passengers by this estimate, less than one a day, because the routes counted have many empty seats.');
  expect(JSON.stringify(result)).not.toMatch(/NaN|None|tightest/);
  expect(presentUnmetDemand(unmet(20, 0, 364)).summary).toBe(result.summary);
  expect(presentUnmetDemand(unmet(20, 0, 365)).summary).toContain('turns away an estimated 0 to 370 passengers');
});

test('no usable data gives the reason and no figures', () => {
  const cannot = (reason: 'noSeats' | 'noRoutes') => presentUnmetDemand({ unclear: [], notFound: [], cannotEstimate: { code: 'TIN', city: 'Tinytown, CA', reason } });
  expect(cannot('noRoutes')).toEqual({ title: 'Unmet demand', summary: 'Unmet demand cannot be estimated for Tinytown, CA (TIN), because none of its passenger routes has at least 20 flights in a month.', columns: [], rows: [], notes: [] });
  expect(cannot('noSeats').summary).toBe('Unmet demand cannot be estimated for Tinytown, CA (TIN), because no passenger seats were reported for it in the last 12 months.');
  expect(presentUnmetDemand({ unclear: [], notFound: ['Atlantis'] }).summary).toBe('Atlantis: no US airport with airline flights found under this name.');
});

test.each([[1_000, 5_000, 'That is at most about one more flight a day.'], [1_000, 73_000, 'That is at most about 20 more flights a day.']])('few extra flights are never written as 0 to 1', (low, high, expected) => {
  expect(presentUnmetDemand(unmet(85, low, high)).summary).toContain(expected);
});
