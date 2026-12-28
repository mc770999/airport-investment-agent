import { expect, test, vi } from 'vitest';
import type { Candidate } from '@/server/modules/airports/public';
import { presentAirports } from '@/server/agent/tools/present-airports';
import { presentCandidates } from '@/server/agent/tools/present-candidates';
import { presentCongestion } from '@/server/agent/tools/present-congestion';
import { presentLongHaul } from '@/server/agent/tools/present-long-haul';
import { presentTraffic } from '@/server/agent/tools/present-traffic';
import { presentUnmetDemand } from '@/server/agent/tools/present-unmet-demand';
import { extraFlightsPerDay, leadersOf, rangeShares, withShares } from '@/server/modules/airports/utils';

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

const candidate = (code: string, score: number, given: Partial<Candidate> = {}): Candidate => ({
  code, city: `${code} City, MA`, region: 'New England', passengers: 1_234_567, gates: 12, growth: 3, yearlyChanges: [4, -2, 1.25], seatsFilled: 70, passengersPerGate: 102_880.6,
  places: { growth: 100, seatsFilled: 50, passengersPerGate: 0 }, score, scoreWithoutGates: 75, comparedWith: 10, ...given,
});
type Ranking = Parameters<typeof presentCandidates>[0];
const ranking = (candidates: Candidate[], leading: number, given: Partial<Ranking> = {}): Ranking => ({
  candidates, total: candidates.length, dataUntil: '2026-08-31', growth: { years: 3, yearEnds: ['2023-08-31'] }, minPassengers: 0, rankBy: 'score', region: 'New England',
  leaders: candidates.slice(0, leading), next: candidates.slice(leading).filter(({ score }, _, [first]) => score === first.score), leadersWithoutGates: candidates.slice(0, 1), unclear: [], notFound: [], unscored: [], moreUnscored: 0, tooSmall: [], ...given,
});

test('the candidates summary names the best score, or all that are about equal', () => {
  const three = [candidate('AAA', 80), candidate('BBB', 77), candidate('CCC', 60)];
  expect(presentCandidates(ranking(three, 1)).summary).toBe('AAA City, MA (AAA) has the highest score of the 3 airports scored in New England: 80 out of 100. Next is BBB City, MA (BBB), with 77.');
  expect(presentCandidates(ranking(three, 2)).summary).toBe('AAA City, MA (AAA) and BBB City, MA (BBB) have the highest scores of the 3 airports scored in New England, and are about equal: 80 and 77 out of 100. Next is CCC City, MA (CCC), with 60.');
  expect(presentCandidates(ranking([...three, candidate('DDD', 60)], 2)).summary).toMatch(/Next are CCC City, MA \(CCC\) and DDD City, MA \(DDD\), with 60 each\.$/);
  expect(presentCandidates(ranking(three, 3, { total: 20 })).summary).toContain('The first 3 of 20 airports are shown.');
  expect(presentCandidates(ranking([three[0], candidate('DDD', 50, { region: 'Pacific' })], 1, { region: undefined })).summary).toBe('AAA City, MA (AAA) scores 80 out of 100 in New England. DDD City, MA (DDD) scores 50 out of 100 in Pacific.');
  expect(presentCandidates(ranking([], 0)).summary).toBe('No airport in our data matches this question.');
});

test('airports without a score are named, and missing gate data is never called no gates', () => {
  const given: Partial<Ranking> = { unscored: [{ code: 'PSM', city: 'Portsmouth, NH', reason: 'noGates' }], moreUnscored: 70, tooSmall: ['Tiny'], notFound: ['Atlantis'], minPassengers: 100_000 };
  const noGates = 'Portsmouth, NH (PSM): we have no gate data for it, so it has no score. It may still have gates.';
  const tooSmall = 'Tiny: fewer than 100,000 boarding passengers a year, so it is not shown.';
  const notFound = 'Atlantis: no US airport with airline flights found under this name.';
  expect(presentCandidates(ranking([], 0, given)).summary).toBe([noGates, tooSmall, notFound].join(' '));
  const items = presentCandidates(ranking([candidate('AAA', 80), candidate('BBB', 60)], 1, given)).notes[0].items;
  expect(items.slice(0, 2)).toEqual([notFound, noGates]);
  expect(items[2]).toMatch(/^70 more airports/);
  expect(items[4]).toContain('Without them, the highest scores would be: AAA City, MA (AAA).');
});

test('a candidate row gives its figures and the reasons for its score', () => {
  const [row] = presentCandidates(ranking([candidate('AAA', 50)], 1)).rows;
  expect(row.cells).toEqual(['50', '3.0%', '70.0%', '102,881', '12', '1,234,567', '+1.3%']);
  expect(row.reasons).toEqual([
    'Score 50: the average of its three places among the 10 other airports scored in New England.',
    'Boarding passengers grew by 3.0% a year over the last 3 years, with recent years counting more, faster than at 100% of them. Year by year, oldest first: +4.0%, -2.0%, and +1.3%.',
    '70.0% of seats are filled, more than at 50% of them.',
    '102,881 passengers a year board per gate, on 12 gates, more than at 0% of them.',
  ]);
});

test('few gates and a fall last year are said as things to check', () => {
  const reasons = (given: Partial<Candidate>) => presentCandidates(ranking([candidate('AAA', 50, given)], 1)).rows[0].reasons.slice(4);
  expect(reasons({ gates: 5, yearlyChanges: [3, -1.9] })).toEqual(['Check first: with a gate count of only 5, one gate more or less changes this result a lot.', 'Check first: passengers fell 1.9% in the last 12 months.']);
  expect(reasons({ gates: 6 })).toEqual([]);
});

type Traffic = Parameters<typeof presentTraffic>[0];
const inYear = (year: number, lastMonth: number) => ({ year, firstMonth: `${year}-01-01`, lastMonth: `${year}-${String(lastMonth).padStart(2, '0')}-01`, departures: 1000, passengers: 80_000, seats: 100_000, internationalPassengers: 5000, filled: 80 });
const lookedUp = (given: Partial<Traffic> = {}): Traffic => ({ airports: [{ code: 'BOS', city: 'Boston, MA', years: [inYear(2025, 12), inYear(2026, 8)] }], savedUntil: '2026-08-31', live: 'nothingNew', unclear: [], notFound: [], ...given });

test('traffic is shown by year, and a part year says which months it covers', () => {
  const result = presentTraffic(lookedUp());
  expect(result.summary).toBe('Boston, MA (BOS): 80,000 boarding passengers in January 2026 to August 2026.');
  expect(result.rows.map(({ name }) => name)).toEqual(['2025', 'January 2026 to August 2026']);
  expect(result.rows[0].cells).toEqual(['80,000', '5,000', '100,000', '80.0%', '1,000']);
});

test('the traffic answer says whether the public API was asked and what it gave', () => {
  const note = (live: Traffic['live']) => presentTraffic(lookedUp({ live })).notes[0].items[1];
  expect(note('added')).toBe('Saved data goes up to August 2026. Newer months were read from the public API within the last hour.');
  expect(note('nothingNew')).toBe('We checked the public API within the last hour, and it has no newer months than August 2026.');
  expect(note('noAnswer')).toBe('The public API did not answer, so this shows saved data up to August 2026.');
  expect(note('notNeeded')).toBe('These years are complete in our saved data.');
});

type Comparison = Parameters<typeof presentCongestion>[0];
const congested = (code: string, score: number) => ({
  code, city: code, score, level: 'medium' as const, extraTaxi: 4, lateShare: 20, airTrafficDelay: 2.5, coverage: 60, places: { extraTaxi: 50, lateShare: 60, airTrafficDelay: 70 },
});
const comparison = (scores: number[], given: Partial<Comparison> = {}): Comparison => ({
  airports: scores.map((score, i) => congested(['AAA', 'BBB', 'CCC', 'DDD'][i], score)), leaders: leadersOf(scores.map((score, i) => congested(['AAA', 'BBB', 'CCC', 'DDD'][i], score)), ({ score }) => score), comparedWith: 300, dataUntil: '2026-08-31', unclear: [], notFound: [], noDelayData: [], notCompared: [], ...given,
});

test('a runway closure is said next to the congestion score and in the unmet demand reasons', () => {
  const limit = { from: '2026-03-30', until: '2026-09-29' };
  const closed = 'A runway at AAA (AAA) was closed for repaving from March 30, 2026 to September 29, 2026, and the FAA limited arrivals.';
  const airport = { ...congested('AAA', 60), limit };
  expect(presentCongestion(comparison([], { airports: [airport] })).rows[0].reasons[1]).toContain(closed);
  const { estimate, ...given } = unmet(85, 73_000, 219_000);
  if (!estimate) throw new Error('no estimate');
  expect(JSON.stringify(presentUnmetDemand({ ...given, cannotEstimate: undefined, estimate: { ...estimate, congestion: airport } }).notes[0])).toContain(closed);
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
    'Score 60. Planes queue 4.0 min before takeoff, more than at 50% of the other airports. 20.0% of flights leave 15 or more minutes late, more than at 60%. System delays, meaning ordinary bad weather, airport operations, heavy traffic and air traffic control, hold up an arriving flight by 2.5 min on average, more than at 70%. The figures cover 60% of flights.',
  ]);
});

type LongHaul = Parameters<typeof presentLongHaul>[0];
const flights = (all: number, longHaul: number) => withShares({ flights: all, longHaul, ifShorter: longHaul, ifLonger: 0 });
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
    code: 'SFO', city: 'San Francisco, CA', dataUntil: '2026-08-31', filled, passengers: 1_000_000, departures: 100_000, turnedAway: { low, high }, shares: rangeShares({ low, high }, 1_000_000), extraFlights: extraFlightsPerDay({ low, high }, 1_000_000, 100_000), shownRoutesShare: 50,
    routes: [{ code: 'LAX', city: 'Los Angeles, CA', passengers: 9000, seats: 10_000, departures: 60, filled: 90, turnedAway: { low: low / 2, high: high / 2 } }], routeCount: 4,
    nearby: [], congestion: undefined, future: undefined,
  },
});

test('unmet demand gives its shares of passengers and its flights per day', () => {
  expect(presentUnmetDemand(unmet(85, 73_000, 219_000)).summary).toBe(
    'At San Francisco, CA (SFO), an estimated 73,000 to 220,000 passengers a year may not get a seat on their first-choice flight, between 7.3% and 21.9% of the passengers who fly today. This is an upper limit for unmet demand, because many of them take another flight. Seats for all of them would take about 20 to 60 more flights a day.',
  );
  expect(presentUnmetDemand(unmet(85, 73_000, 219_000)).notes[0].items[1]).toBe('The 1 routes with the largest estimates, of 4, hold 50.0% of the total.');
});

test('many flights are called full only from 80% of seats filled', () => {
  const why = (filled: number) => presentUnmetDemand(unmet(filled, 73_000, 219_000)).notes[0].items[0];
  expect(why(80)).toBe('80.0% of the seats leaving San Francisco, CA (SFO) are filled on average, so many flights are full on busy days.');
  expect(why(79.9)).toBe('79.9% of the seats leaving San Francisco, CA (SFO) are filled on average. This is below 80%, so we cannot say that many flights are full.');
  expect(why(81)).toContain('so many flights are full');
});

test('almost nobody turned away is said in words', () => {
  const result = presentUnmetDemand(unmet(20, 0, 0.5));
  expect(result.summary).toBe('At San Francisco, CA (SFO), almost everyone gets a seat on their first-choice flight by this estimate, with less than one a day left out, because the routes counted have many empty seats.');
  expect(JSON.stringify(result)).not.toMatch(/NaN|None|largest estimates/);
  expect(presentUnmetDemand(unmet(20, 0, 364)).summary).toBe(result.summary);
  expect(presentUnmetDemand(unmet(20, 0, 365)).summary).toContain('an estimated 0 to 370 passengers');
});

test('no usable data gives the reason and no figures', () => {
  const cannot = (reason: 'noSeats' | 'noRoutes') => presentUnmetDemand({ unclear: [], notFound: [], cannotEstimate: { code: 'TIN', city: 'Tinytown, CA', reason } });
  expect(cannot('noRoutes')).toEqual({ title: 'Unmet demand', summary: 'Unmet demand cannot be estimated for Tinytown, CA (TIN), because none of its passenger routes has at least 20 flights in a month.', columns: [], rows: [], notes: [] });
  expect(cannot('noSeats').summary).toBe('Unmet demand cannot be estimated for Tinytown, CA (TIN), because no passenger seats were reported for it in the last 12 months.');
  expect(presentUnmetDemand({ unclear: [], notFound: ['Atlantis'] }).summary).toBe('Atlantis: no US airport with airline flights found under this name.');
});

test.each([[1_000, 5_000, 'Seats for all of them would take at most about one more flight a day.'], [1_000, 73_000, 'Seats for all of them would take at most about 20 more flights a day.']])('few extra flights are never written as 0 to 1', (low, high, expected) => {
  expect(presentUnmetDemand(unmet(85, low, high)).summary).toContain(expected);
});
