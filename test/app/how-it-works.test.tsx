import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, test, vi } from 'vitest';
import HowItWorksPage from '@/app/how-it-works/page';
import messages from '@/common/messages/en.json';
import { SOURCE_GROUPS } from '@/front/features/method/public';
import { getDataPeriods, getMethodSettings } from '@/server/modules/airports/action';
import { airportSettings } from '@/server/modules/airports/config';
import { RUNWAY_CLOSURES } from '@/server/modules/airports/constants';

vi.mock('@/server/modules/airports/action', async (importOriginal) => {
  const actions = await importOriginal<typeof import('@/server/modules/airports/action')>();
  return { ...actions, getMethodSettings: vi.fn(actions.getMethodSettings), getDataPeriods: vi.fn() };
});

const year = { firstMonth: '2025-09-01', newestMonth: '2026-08-01' };
const failure = { ok: false, code: 'UNEXPECTED', canRetry: true } as const;
const staticLinks = SOURCE_GROUPS.flatMap(({ sources }) => sources.flatMap(({ href, links }) => [href, ...Object.values<{ href: string }>(links).map((link) => link.href)]));
const page = async () => renderToStaticMarkup(await HowItWorksPage());

beforeEach(() => {
  vi.mocked(getDataPeriods).mockResolvedValue({ ok: true, data: { expansion: { firstMonth: '2022-09-01', newestMonth: '2026-08-01' }, routes: year, delays: year } });
});

test('every question has its section and a link to it', async () => {
  const html = await page();
  for (const [id, { title }] of Object.entries(messages.method.questions)) {
    expect(html).toContain(`<section id="${id}"`);
    expect(html).toContain(`href="#${id}"`);
    expect(html).toContain(`>${title}</a>`);
  }
  expect(html).toContain('<section id="sources"');
  expect(html).toContain('href="#sources"');
  expect(html).not.toMatch(/\{\w+\}/);
});

test('the numbers on the page come from the settings', async () => {
  const html = await page();
  const { score, longFlight, congestion, unmetDemand } = airportSettings;
  expect(html).toContain(`${score.weightsPercent.passengersPerGate}%`);
  expect(html).toContain(`${congestion.score.weightsPercent.waiting}%`);
  expect(html).toContain(`fastest ${congestion.waiting.quietPercentile}%`);
  expect(html).toContain(`at least ${congestion.runway.minLengthFeet.toLocaleString('en-US')} feet`);
  expect(html).toContain(`from ${longFlight.rules.defaultMiles.toLocaleString('en-US')} miles`);
  expect(html).toContain(`with ${unmetDemand.veryFull.defaultPercent}% or more`);
  expect(html).toContain(`spread of ${unmetDemand.estimate.lowSpreadShare * 100}% to ${unmetDemand.estimate.highSpreadShare * 100}%`);
  expect(html).toContain('September 2022 to August 2026');
});

test('the page states the limits of the numbers', async () => {
  const html = await page();
  expect(html).not.toMatch(/upper limit|all takeoffs/i);
  expect(html).toContain('the real number can be lower or higher');
  expect(html).toContain('Private and military flights are not counted');
  expect(html).toContain('only flights inside the US');
});

test('terminal expansion shows its own months, and the traffic API is not listed as a source of an answer', async () => {
  const html = await page();
  const { expansion, routes } = messages.method.sources;
  const listedFrom = (name: string) => html.slice(html.indexOf(`>${name}</a>`)).split('</li>')[0];
  expect(listedFrom(expansion.title)).toContain('Months used: September 2022 to August 2026.');
  expect(listedFrom(routes.title)).toContain('Months used: September 2025 to August 2026.');
  expect(html).not.toContain('data.bts.gov');
  expect(html).not.toContain('>BTS T-100 by airport</a>');
});

test('every source has a link', async () => {
  const html = await page();
  expect(staticLinks).toHaveLength(9);
  const links = [...staticLinks, ...Object.values(RUNWAY_CLOSURES).flatMap(({ sources }) => sources)];
  for (const href of links) expect(html).toContain(`href="${href.replaceAll('&', '&amp;')}"`);
});

test('the sources are in two groups of three rows, and every one is loaded by hand', async () => {
  const html = await page();
  const { sourcesTitle, sourcesNote, sourceGroups, sources, loadedAgain } = messages.method;
  expect(html).toContain(`>${sourcesTitle}</a>`);
  expect(html).toContain(sourcesNote);
  expect(html).toContain('© OpenStreetMap contributors');

  const groups = html.slice(html.indexOf('<section id="sources"')).split('<h3').slice(1);
  expect(groups).toHaveLength(2);
  expect(groups[0]).toContain(sourceGroups.main.title);
  expect(groups[1]).toContain(sourceGroups.collected.title);
  const rows = groups.map((group) => group.split('<li').slice(1));
  expect(rows.map((inGroup) => inGroup.length)).toEqual([3, 3]);

  const { crons } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  expect(crons).toHaveLength(1);
  expect(crons[0].path).toBe('/api/cron/load-traffic');
  expect(html).not.toContain('Monday');

  expect(rows[0][0]).toContain(sources.expansion.title);
  for (const row of rows.flat()) expect(row).toContain(loadedAgain);

  const [runwayRow, gateRow, airportRow] = rows[1];
  expect(runwayRow).toContain(sources.runways.links.faaAirports);
  for (const { sources: news } of Object.values(RUNWAY_CLOSURES)) for (const link of news) expect(runwayRow).toContain(`href="${link}"`);
  expect(gateRow).toContain(`>${sources.gates.links.worcester}</a>`);
  expect(airportRow).toContain(`>${sources.airports.links.census}</a>`);
});

test('a failed settings action shows the error text', async () => {
  vi.mocked(getMethodSettings).mockResolvedValueOnce(failure);
  const html = await page();
  expect(html).toContain(messages.errors.UNEXPECTED);
  expect(html).not.toContain(messages.method.questions.congestion.shows);
  expect(html).toContain(staticLinks[0].replaceAll('&', '&amp;'));
});

test('without the months the sources are still listed, with the reason', async () => {
  vi.mocked(getDataPeriods).mockResolvedValue({ ...failure, code: 'AIRPORT_DATA_MISSING' });
  const html = await page();
  expect(html).toContain(messages.errors.AIRPORT_DATA_MISSING);
  expect(html).not.toContain('Months used');
  expect(html).toContain(staticLinks[0].replaceAll('&', '&amp;'));
});
