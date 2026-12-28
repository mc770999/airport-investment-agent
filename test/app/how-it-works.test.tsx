import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import HowItWorksPage from '@/app/how-it-works/page';
import messages from '@/common/messages/en.json';
import { getScoringRules } from '@/server/modules/airports/action';

vi.mock('@/server/modules/airports/action', () => ({ getScoringRules: vi.fn() }));

const page = async () => renderToStaticMarkup(await HowItWorksPage());

test('the scoring table is shown, or the reason why it is missing', async () => {
  const rule = { name: 'Growth', measure: 'a year', why: 'because', weight: '25%', noPoints: '0%', allPoints: '10%' };
  vi.mocked(getScoringRules).mockResolvedValue({ ok: true, data: [rule] });
  expect(await page()).toContain('25%');

  vi.mocked(getScoringRules).mockResolvedValue({ ok: false, code: 'UNEXPECTED', canRetry: true });
  expect(await page()).toContain(messages.errors.UNEXPECTED);
});
