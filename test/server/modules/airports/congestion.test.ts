import { expect, test, vi } from 'vitest';
import type { MeasureValue } from '@/common/types/congestion';
import { compareCongestion, setCongestionWeights } from '@/server/modules/airports/action';
import { compareCongestion as calculate } from '@/server/modules/airports/service';
import { chooseCongestionWeights, describeCongestionAirport, findHigherScore, findMoreCongested, scoreCongestion } from '@/server/modules/airports/utils';

vi.mock('@/server/db', async () => {
  const { CONGESTION_AIRPORTS } = await import('../../../congestion-airports');
  return { db: await (await import('../../../database')).createTestDatabase(CONGESTION_AIRPORTS) };
});

const compare = (firstAirport: string, secondAirport: string) => calculate({ firstAirport, secondAirport });
const measured = (amount: number, per: number): MeasureValue => ({ status: 'measured', amount, per, value: amount / per });
const measureOf = async (measure: string, first = 'LAX', second = 'SNA') => (await compare(first, second)).measures.find((compared) => compared.measure === measure);

test.each([
  ['lateFlights', [38_776, 188_270, '20.6'], [9_188, 44_736, '20.5'], 'same'],
  ['waiting', [1_383_996, 188_270, '7.4'], [344_308, 44_736, '7.7'], 'same'],
  ['airTrafficDelay', [416_653, 187_980, '2.2'], [81_744, 44_679, '1.8'], 'first'],
  ['takeoffsPerRunway', [266_850, 4, '66712.5'], [51_447, 1, '51447.0'], 'first'],
] as const)('LAX and SNA: %s', async (measure, first, second, more) => {
  const compared = await measureOf(measure);
  const shown = (value?: MeasureValue) => value?.status === 'measured' && [value.amount, value.per, value.value.toFixed(1)];
  expect([shown(compared?.first), shown(compared?.second), compared?.more]).toEqual([[...first], [...second], more]);
});

test('LAX and SNA have their share of measured passenger flights and all months', async () => {
  const { first, second, firstMonth, newestMonth } = await compare('LAX', 'SNA');
  expect([first.coveragePercent, second.coveragePercent]).toEqual([74, 88]);
  expect([first.hasMissingMonths, first.isCoverageLow, second.isCoverageLow]).toEqual([false, false, false]);
  expect([firstMonth, newestMonth]).toEqual(['2025-09-01', '2026-08-01']);
});

test('the other way round, the second airport is the more congested one', async () => {
  const { measures } = await compare('SNA', 'LAX');
  expect(measures.map(({ more }) => more)).toEqual(['same', 'same', 'second', 'second']);
});

test('a difference just under 10% of the larger number is about the same, 10% is not', () => {
  expect(findMoreCongested(measured(1_000, 100), measured(901, 100))).toBe('same');
  expect(findMoreCongested(measured(901, 100), measured(1_000, 100))).toBe('same');
  expect(findMoreCongested(measured(1_000, 100), measured(900, 100))).toBe('first');
  expect(findMoreCongested(measured(900, 100), measured(1_000, 100))).toBe('second');
  expect(findMoreCongested(measured(18, 100), measured(20, 100))).toBe('second');
});

test('two zeros are about the same', () => {
  expect(findMoreCongested(measured(0, 100), measured(0, 50))).toBe('same');
});

test('an airport without delay data is not measured next to a measured one, and only runways are compared', async () => {
  const { second, measures } = await compare('LAX', 'HVN');
  expect(second).toMatchObject({ monthsWithDelayData: 0, coveragePercent: undefined, isCoverageLow: false });
  expect(measures.map((compared) => [compared.first.status, compared.second.status, compared.more])).toEqual([
    ['measured', 'notMeasured', 'unknown'], ['measured', 'notMeasured', 'unknown'], ['measured', 'notMeasured', 'unknown'], ['measured', 'measured', 'first'],
  ]);
});

test('two airports without delay data are both not measured, and a runway under 5,000 feet gives no data', async () => {
  const { measures } = await compare('HVN', 'PQI');
  expect(measures[0]).toMatchObject({ first: { status: 'notMeasured' }, second: { status: 'notMeasured' }, more: 'unknown' });
  expect(measures[3]).toMatchObject({ first: { status: 'measured' }, second: { status: 'noData' }, more: 'unknown' });
});

test('a runway of exactly 5,000 feet counts and one of 4,999 feet does not', async () => {
  expect(await measureOf('takeoffsPerRunway', 'BUR', 'SNA')).toMatchObject({ first: { amount: 30_000, per: 1 } });
});

test('a low share of measured flights is warned about, and missing months are marked', async () => {
  const { first } = await compare('BUR', 'SNA');
  expect(first).toMatchObject({ monthsWithDelayData: 9, hasMissingMonths: true, coveragePercent: 30, isCoverageLow: true });
});

test('the share of measured flights warns under 50% and is never above 100%', () => {
  const share = (measuredDepartures: number) =>
    describeCongestionAirport({ code: 'LAX', city: 'Los Angeles, CA' }, { measuredDepartures, passengerTakeoffs: 1_000, monthsWithDelayData: 12 } as Parameters<typeof describeCongestionAirport>[1]);
  expect(share(499)).toMatchObject({ coveragePercent: 49, isCoverageLow: true });
  expect(share(500)).toMatchObject({ coveragePercent: 50, isCoverageLow: false });
  expect(share(1_200)).toMatchObject({ coveragePercent: 100, isCoverageLow: false });
});

test('only the chosen measures are compared, in our order', async () => {
  const { measures } = await calculate({ firstAirport: 'LAX', secondAirport: 'SNA', measures: ['takeoffsPerRunway', 'waiting', 'waiting'] });
  expect(measures.map(({ measure }) => measure)).toEqual(['waiting', 'takeoffsPerRunway']);
});

test.each([
  ['LAX', 'lax', 'SAME_AIRPORT'],
  ['LAX', 'ZZZ', 'AIRPORT_NOT_FOUND'],
  ['ZZZ', 'LAX', 'AIRPORT_NOT_FOUND'],
  ['LAX', 'BOS', 'CONGESTION_DATA_MISSING'],
  ['LAX', 'Santa Ana', 'INVALID_INPUT'],
])('%s and %s fail with %s', async (firstAirport, secondAirport, code) => {
  expect(await compareCongestion({ firstAirport, secondAirport })).toMatchObject({ ok: false, code });
});

const scored = async (input: Partial<Parameters<typeof calculate>[0]> = {}) => calculate({ firstAirport: 'LAX', secondAirport: 'SNA', ...input });

test('with our weights LAX scores 41 and SNA 37, about equal', async () => {
  const { score, measures } = await scored();
  expect(score).toMatchObject({ first: { score: 41 }, second: { score: 37 }, more: 'same', usesOurWeights: true, chosenByAi: false });
  expect(measures.map(({ weight, firstPoints, secondPoints }) => [weight, firstPoints?.toFixed(1), secondPoints?.toFixed(1)])).toEqual([
    [25, '9.3', '9.2'], [25, '8.4', '9.2'], [25, '6.9', '5.7'], [25, '16.7', '12.9'],
  ]);
});

const chosen = (input: Parameters<typeof chooseCongestionWeights>[0]) => chooseCongestionWeights(input);
const runwaysOnly = chosen({ takeoffsPerRunway: 100 });

test('the user weights change the score, and our score is kept next to it', async () => {
  const { score, measures } = await scored({ chosenWeights: runwaysOnly });
  expect(score).toMatchObject({ first: { score: 67, scoreWithOurWeights: 41 }, second: { score: 51, scoreWithOurWeights: 37 }, more: 'first', moreWithOurWeights: 'same', usesOurWeights: false, chosenByAi: false });
  expect(measures.map(({ weight, ourWeight }) => [weight, ourWeight])).toEqual([[0, 25], [0, 25], [0, 25], [100, 25]]);
});

test('weights that are not named share the rest in the proportion of ours', () => {
  expect(chosen({ waiting: 40 })).toEqual({ weights: { lateFlights: 20, waiting: 40, airTrafficDelay: 20, takeoffsPerRunway: 20 }, chosenByAi: false });
});

test('the remembered weights of the compared measures are scaled to 100 in their proportion', async () => {
  const { measures, score } = await scored({ measures: ['waiting', 'takeoffsPerRunway'], chosenWeights: chosen({ lateFlights: 40, waiting: 30, airTrafficDelay: 20, takeoffsPerRunway: 10 }) });
  expect(measures.map(({ weight }) => weight)).toEqual([75, 25]);
  expect(score).toMatchObject({ usesOurWeights: false, zeroWeightsReplaced: false });
});

test('only compared measures with 0% get our weights, and the result says so', async () => {
  const { measures, score } = await scored({ measures: ['waiting', 'lateFlights'], chosenWeights: { ...runwaysOnly, chosenByAi: true } });
  expect(measures.map(({ weight }) => weight)).toEqual([50, 50]);
  expect(score).toMatchObject({ usesOurWeights: true, chosenByAi: false, zeroWeightsReplaced: true });
});

test('equal weights count as ours, also with thirds', async () => {
  const { score } = await scored({ measures: ['lateFlights', 'waiting', 'airTrafficDelay'], chosenWeights: chosen({}) });
  expect(score.usesOurWeights).toBe(true);
});

test('only the compared measures have a weight, and they share the 100', async () => {
  const equal = await scored({ measures: ['waiting', 'takeoffsPerRunway'] });
  expect(equal.measures.map(({ weight }) => weight)).toEqual([50, 50]);
  expect(equal.score).toMatchObject({ first: { score: 50 }, second: { score: 44 }, more: 'first', usesOurWeights: true, zeroWeightsReplaced: false });
});

test('weights the AI chose are marked, also when they are the same as ours', async () => {
  const { score } = await scored({ chosenWeights: chosen({ lateFlights: 25, waiting: 25, airTrafficDelay: 25, takeoffsPerRunway: 25, weightsChosenByAi: true }) });
  expect(score).toMatchObject({ chosenByAi: true, usesOurWeights: true });
});

test('an airport with a missing number gets no score and no points, and nobody leads', async () => {
  const { score, measures } = await scored({ secondAirport: 'HVN' });
  expect([score.first?.score, score.second, score.more, score.moreWithOurWeights]).toEqual([41, undefined, 'unknown', 'unknown']);
  expect(measures.map(({ secondPoints }) => secondPoints)).toEqual([undefined, undefined, undefined, undefined]);
});

test('an airport without delay data has a score when only runways are compared', async () => {
  const { score } = await scored({ secondAirport: 'HVN', measures: ['takeoffsPerRunway'] });
  expect(score.second?.score).toBe(5);
});

test.each([
  ['a total that is not 100', { lateFlights: 30, waiting: 30, airTrafficDelay: 30, takeoffsPerRunway: 30 }],
  ['more than 100 from some', { lateFlights: 60, waiting: 60 }],
  ['a weight under 0', { lateFlights: -1 }],
  ['a measure that does not exist', { size: 10 }],
  ['chosen by AI without weights', { weightsChosenByAi: true }],
  ['chosen by AI with only some weights', { waiting: 40, weightsChosenByAi: true }],
])('%s is refused', async (_, input) => {
  expect(await setCongestionWeights(input as object)).toMatchObject({ ok: false, code: 'INVALID_INPUT' });
});

test('points are 0 below a scale and the whole weight above it', () => {
  const weights = { lateFlights: 25, waiting: 25, airTrafficDelay: 25, takeoffsPerRunway: 25 };
  const at = (late: number, waiting: number, airTraffic: number, takeoffs: number) =>
    scoreCongestion([['lateFlights', measured(late, 1)], ['waiting', measured(waiting, 1)], ['airTrafficDelay', measured(airTraffic, 1)], ['takeoffsPerRunway', measured(takeoffs, 1)]], weights, weights)?.score;
  expect([at(0, 0, 0, 0), at(15, 4, 0, 0), at(30, 14, 8, 100_000), at(90, 60, 50, 500_000)]).toEqual([0, 0, 100, 100]);
});

test('scores less than 5 points apart are about equal, 5 apart are not', () => {
  expect([findHigherScore(41, 37), findHigherScore(42, 37), findHigherScore(37, 42), findHigherScore(undefined, 42)]).toEqual(['same', 'first', 'second', 'unknown']);
});
