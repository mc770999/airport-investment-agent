import { expect, test } from 'vitest';
import { FAKE_KEYS } from '../../fake-keys';
import { containsApiKey, hideApiKeys, providerOfKey } from '@/common/data/ai-providers';

test.each(FAKE_KEYS)('a %s key is found and hidden wherever it is pasted', (provider, key) => {
  expect(providerOfKey(key)?.id).toBe(provider);
  for (const before of ['', 'my key is ', 'API_KEY=', 'OPENAI_API_KEY_', '"', 'key:', 'mykey']) {
    expect(containsApiKey(`${before}${key}`)).toBe(true);
    expect(hideApiKeys(`${before}${key} please`)).toBe(`${before}[hidden key] please`);
  }
});

test('every key in a text is hidden', () => {
  expect(hideApiKeys(FAKE_KEYS.map(([, key]) => key).join('\n'))).toBe(FAKE_KEYS.map(() => '[hidden key]').join('\n'));
});

test.each([
  'a risk-weighted-average-cost-of-capital view',
  'Risk-adjusted-return-on-invested-capital',
  'a desk-by-desk-comparison-of-the-terminals',
  'Which airports in New England are best?',
  'sk-short',
  'a task-or-resource-allocation-for-each-terminal',
])('ordinary text stays as it is: %s', (text) => {
  expect(containsApiKey(text)).toBe(false);
  expect(hideApiKeys(text)).toBe(text);
});
