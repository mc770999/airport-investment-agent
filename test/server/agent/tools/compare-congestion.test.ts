import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test';
import { expect, test, vi } from 'vitest';
import messages from '@/common/messages/en.json';
import { createAirportAgent } from '@/server/agent/airport-agent';
import { agentInstructions } from '@/server/agent/instructions';
import { stateFrom } from '@/server/agent/state';
import { longFlightSettings, scoringRules } from '@/server/modules/airports/utils';
import { loadSettings } from '../../../../scripts/lib/config';

vi.mock('@/server/db', async () => {
  const { CONGESTION_AIRPORTS } = await import('../../../congestion-airports');
  return { db: await (await import('../../../database')).createTestDatabase(CONGESTION_AIRPORTS) };
});

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };

async function answer(input: object) {
  let step = 0;
  const model = new MockLanguageModelV4({
    doStream: async () => ({
      stream: convertArrayToReadableStream([
        ...(step++ === 0 ? [{ type: 'tool-call' as const, toolCallId: 'c', toolName: 'compareCongestion', input: JSON.stringify(input) }] : []),
        { type: 'finish' as const, usage, finishReason: { unified: step === 1 ? ('tool-calls' as const) : ('stop' as const), raw: undefined } },
      ]),
    }),
  });
  const result = await (await createAirportAgent(model, stateFrom([]))).stream({ prompt: 'Compare LA and Santa Ana airport congestion levels' });
  await result.consumeStream();
  const [shown] = (await result.steps).flatMap(({ toolResults }) => toolResults);
  if (shown.toolName !== 'compareCongestion' || shown.dynamic) throw new Error('The tool did not run');
  return shown.output;
}

async function tableFor(firstAirport: string, secondAirport: string, measures?: string[], extra: object = {}) {
  const output = await answer({ firstAirport, secondAirport, measures, ...extra });
  if (!output.ok) throw new Error(output.code);
  return output.data;
}

const LAX = 'Los Angeles, CA (LAX)';
const SNA = 'Santa Ana, CA (SNA)';
const HVN = 'New Haven, CT (HVN)';

test('LAX and SNA are shown side by side with the conclusion', async () => {
  const table = await tableFor('LAX', 'SNA');
  expect(table.summary).toBe(`${LAX} is more congested on 2 of the 4 compared measures: air traffic delay and takeoffs per runway (an estimate). They are about the same on late flights and waiting for takeoff. Months: September 2025 to August 2026. Total score, an estimate: LAX 41 and SNA 37 out of 100, about equal.`);
  expect(table.columns.map(({ label }) => label)).toEqual([LAX, SNA, 'More congested']);
  expect(table.rows.map(({ name, cells }) => [name, ...cells])).toEqual([
    ['Late flights', '20.6%', '20.5%', 'About the same'],
    ['Waiting for takeoff', '7.4 min a flight', '7.7 min a flight', 'About the same'],
    ['Air traffic delay', '2.2 min a flight', '1.8 min a flight', LAX],
    ['Takeoffs per runway (estimate)', '66,713', '51,447', LAX],
    ['Total score (estimate)', '41', '37', 'About equal'],
  ]);
  expect(table.rows[1].reasons).toEqual([
    'Extra minutes from leaving the gate to takeoff, compared with a quiet time at the same airport.',
    `${LAX}: 1,383,996 extra minutes over 188,270 measured departures.`,
    `${SNA}: 344,308 extra minutes over 44,736 measured departures.`,
    'About the same, because the difference is below 10% of the larger number.',
    'In the score: 25%, from 4 min a flight or less (no points) to 14 min a flight or more (all points).',
    'Estimate. Points out of 25: LAX 8.4 and SNA 9.2.',
  ]);
  expect(table.rows[4].reasons).toEqual([
    'Estimate. LAX: 9.3 + 8.4 + 6.9 + 16.7 = 41, rounded once at the end.',
    'Estimate. SNA: 9.2 + 9.2 + 5.7 + 12.9 = 37, rounded once at the end.',
    'Weights used: late flights 25%, waiting for takeoff 25%, air traffic delay 25%, and takeoffs per runway 25%.',
    'Scores less than 5 points apart count as about equal.',
    'The weights and the scales are our own judgment, not an industry standard.',
  ]);
  expect(table.rows[3].reasons.slice(1, 3)).toEqual([`${LAX}: 266,850 takeoffs on 4 runways.`, `${SNA}: 51,447 takeoffs on 1 runway.`]);
  expect(table.notes[0]).toEqual({ title: 'How much of the flights is measured', items: [`${LAX}: delay data covers 74% of its passenger flights.`, `${SNA}: delay data covers 88% of its passenger flights.`] });
  expect(table.notes.map(({ title }) => title)).toEqual(['How much of the flights is measured', 'Assumptions', 'How the score works', 'Limits', 'Sources']);
});

test('an airport without delay data shows what is not measured', async () => {
  const table = await tableFor('LAX', 'HVN');
  expect(table.summary).toBe(`${LAX} is more congested on the only compared measure, takeoffs per runway (an estimate). Not compared, because a number is missing: late flights, waiting for takeoff, and air traffic delay. Months: September 2025 to August 2026. HVN has no total score, because a number is missing: late flights, waiting for takeoff, and air traffic delay. Total score, an estimate: LAX 41 out of 100.`);
  expect(table.rows[4].cells).toEqual(['41', 'No score', 'Cannot be compared']);
  expect(table.rows[0].cells).toEqual(['20.6%', 'Not measured', 'Cannot be compared']);
  expect(table.rows[0].reasons[2]).toBe(`${HVN}: not measured, because there is no delay data for its flights.`);
  expect(table.notes[0].items[1]).toBe(`${HVN}: not measured. It has no delay data.`);
});

test('few measured flights and missing months are said', async () => {
  const { summary, notes } = await tableFor('BUR', 'SNA');
  expect(summary).toContain('Check first: delay data covers only 30% of the passenger flights at Burbank, CA (BUR).');
  expect(notes[0].items.slice(0, 2)).toEqual([
    'Burbank, CA (BUR): delay data covers only 30% of its passenger flights, so its delay numbers may not stand for the whole airport.',
    'Burbank, CA (BUR): delay data is there for only 9 of the 12 months.',
  ]);
});

test('a mixed result says it is mixed', async () => {
  const { summary } = await tableFor('BUR', 'SNA');
  expect(summary).toContain('It is mixed. Of the 4 compared measures, Burbank, CA (BUR) is more congested on 1 (air traffic delay) and Santa Ana, CA (SNA) on 3 (late flights, waiting for takeoff, and takeoffs per runway (an estimate)).');
});

test('airports about the same, or without any measure to compare, say so', async () => {
  expect((await tableFor('LAX', 'SNA', ['waiting'])).summary).toContain(`${LAX} and ${SNA} are about the same on the only compared measure, waiting for takeoff.`);
  expect((await tableFor('LAX', 'SNA', ['lateFlights', 'waiting'])).summary).toContain(`${LAX} and ${SNA} are about the same on all 2 compared measures.`);
  expect((await tableFor('HVN', 'PQI')).summary).toContain(`${HVN} and Presque Isle, ME (PQI) cannot be compared on these measures.`);
});

test('weights the AI chose are labelled, with the score of our weights next to them', async () => {
  const weights = { lateFlights: 20, waiting: 40, airTrafficDelay: 30, takeoffsPerRunway: 10 };
  const table = await tableFor('LAX', 'SNA', undefined, { weights, weightsChosenByAi: true });
  expect(table.summary).toContain('Months: September 2025 to August 2026. Weights chosen by AI: late flights 20%, waiting for takeoff 40%, air traffic delay 30%, and takeoffs per runway 10%. With our weights: LAX 41 and SNA 37. Total score, an estimate: LAX 36 and SNA 34 out of 100, about equal.');
  expect(table.rows.slice(4).map(({ name, cells }) => [name, ...cells])).toEqual([['Total score (estimate)', '36', '34', 'About equal'], ['Score with our weights (estimate)', '41', '37', 'About equal']]);
  expect(table.notes[2].items).toContain('The AI chose these weights. They are a suggestion and you can change them. Another run may choose different ones.');
});

test('the user weights are labelled as theirs, and the higher score is named', async () => {
  const { summary } = await tableFor('LAX', 'SNA', undefined, { weights: { lateFlights: 0, waiting: 0, airTrafficDelay: 0, takeoffsPerRunway: 100 } });
  expect(summary).toContain('Your weights: late flights 0%, waiting for takeoff 0%, air traffic delay 0%, and takeoffs per runway 100%. With our weights: LAX 41 and SNA 37. Total score, an estimate: LAX 67 and SNA 51 out of 100, higher at LAX.');
});

test('a known failure reaches the AI with its code', async () => {
  expect(await answer({ firstAirport: 'LAX', secondAirport: 'LAX' })).toMatchObject({ ok: false, code: 'SAME_AIRPORT' });
});

test('the texts and instructions never say taxi, and name the quiet time the loader uses', () => {
  const shown = JSON.stringify([messages.tools.compareCongestion, messages.errors]) + agentInstructions(scoringRules(), longFlightSettings());
  expect(shown.toLowerCase()).not.toContain('taxi');
  expect(messages.tools.compareCongestion.assumptions.quietTime).toContain(`fastest ${loadSettings.delays.quietGateToTakeoffPercentile}%`);
});
