import { RetryError } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { beforeEach, expect, test, vi } from 'vitest';
import { callError } from '../../../call-error';
import { jar, setCookies } from '../../../cookies';
import { ANTHROPIC_KEY, FAKE_KEYS, OPENAI_KEY, OPENROUTER_KEY } from '../../../fake-keys';
import { ANTHROPIC_BUSY_BODY, GOOGLE_BUSY_BODY, GOOGLE_NO_FREE_QUOTA_BODY, GOOGLE_REFUSED_KEYS, OPENAI_BUSY_BODY } from '../../../provider-errors';
import { BUSY_MODEL_BODY, DAILY_LIMIT_BODY, openRouterError } from '../../../openrouter-errors';
import { ensureVisitorId } from '@/server/infra/visitor-cookie';
import { getAiSetup, removeApiKey, saveApiKey } from '@/server/infra/ai/api-key-actions';
import { aiSettings } from '@/server/infra/ai/config';
import { isKeyRefused, isLimitReached, isModelBusy } from '@/server/infra/ai/api-key-errors';

const provider = vi.hoisted(() => ({ model: undefined as unknown }));

vi.mock('next/headers', async () => await import('../../../cookies'));
vi.mock('@/server/infra/ai/models', () => ({ createModel: () => provider.model }));

const failing = (error: Error) =>
  new MockLanguageModelV4({
    doGenerate: async () => {
      throw error;
    },
  });

const accepting = new MockLanguageModelV4({
  doGenerate: {
    content: [{ type: 'text', text: 'OK' }],
    finishReason: { unified: 'stop', raw: undefined },
    usage: { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } },
    warnings: [],
  },
});

beforeEach(() => {
  vi.unstubAllGlobals();
  jar.clear();
  setCookies.length = 0;
  provider.model = accepting;
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

test('a saved key lives only in a cookie that scripts cannot read, and is never sent back', async () => {
  const result = await saveApiKey({ provider: 'openai', apiKey: OPENAI_KEY });
  expect(result.ok).toBe(true);
  expect(JSON.stringify(result)).not.toContain(OPENAI_KEY);
  const cookie = setCookies.find(({ name }) => name === 'api-key-openai');
  expect(cookie).toMatchObject({ value: OPENAI_KEY, options: { httpOnly: true, sameSite: 'strict', path: '/api' } });
});

test('a removed key is cleared', async () => {
  jar.set('api-key-openai', OPENAI_KEY);
  await removeApiKey({ provider: 'openai' });
  expect(setCookies[0]).toMatchObject({ name: 'api-key-openai', value: '', options: { httpOnly: true, maxAge: 0 } });
});

test.each([
  ['the saved model', { 'api-key-google': FAKE_KEYS[0][1], 'api-key-anthropic': ANTHROPIC_KEY }, 'anthropic:claude-sonnet-5-6', ['anthropic', 'google', 'openai', 'openrouter']],
  ['the only saved key', { 'api-key-openai': OPENAI_KEY }, undefined, ['openai', 'google', 'anthropic', 'openrouter']],
  ['nothing saved yet', {}, undefined, ['google', 'openai', 'anthropic', 'openrouter']],
])('the provider of the user comes first, and the others are secondary: %s', async (_, saved, modelId, order) => {
  Object.entries(saved).forEach(([name, key]) => jar.set(name, key));
  if (modelId) jar.set(aiSettings.modelCookie.name, modelId);
  const result = await getAiSetup();
  if (!result.ok) throw new Error(result.code);
  expect(result.data.provider).toBe(order[0]);
  expect(result.data.keys.map(({ provider: id }) => id)).toEqual(order);
});

test('a saved model that is no longer offered gives way to the default model of a saved key', async () => {
  jar.set('api-key-openrouter', OPENROUTER_KEY);
  jar.set(aiSettings.modelCookie.name, 'openrouter:nvidia/nemotron-3-ultra-550b-a55b:free');
  expect(await getAiSetup()).toMatchObject({ ok: true, data: { modelId: 'openrouter:z-ai/glm-5.3:free' } });
});

test('the visitor cookie cannot be read by scripts', async () => {
  await ensureVisitorId();
  expect(setCookies[0].options).toMatchObject({ httpOnly: true, sameSite: 'lax' });
});

test.each([
  [callError(401), 'API_KEY_NOT_VALID'],
  [callError(403), 'API_KEY_NOT_VALID'],
  [callError(402), 'API_KEY_LIMIT'],
  [callError(429), 'API_KEY_LIMIT'],
  [callError(500), 'API_KEY_NOT_CHECKED'],
])('a key is not saved when the provider refuses the check (%#)', async (error, code) => {
  provider.model = failing(error);
  const result = await saveApiKey({ provider: 'openai', apiKey: OPENAI_KEY });
  expect(result).toMatchObject({ ok: false, code });
  expect(JSON.stringify(result)).not.toContain('internal detail');
  expect(setCookies).toEqual([]);
});

const keyCheckAnswers = (status: number, body = 'internal detail') => {
  const request = vi.fn(async (_url: string, _init: RequestInit) => new Response(body, { status }));
  vi.stubGlobal('fetch', request);
  return request;
};

test('an OpenRouter key is checked without asking a model, and its free models can then be chosen', async () => {
  const model = failing(new Error('called'));
  provider.model = model;
  const request = keyCheckAnswers(200);
  const result = await saveApiKey({ provider: 'openrouter', apiKey: OPENROUTER_KEY });
  if (!result.ok) throw new Error(result.code);
  expect(request).toHaveBeenCalledExactlyOnceWith('https://openrouter.ai/api/v1/key', expect.objectContaining({ headers: { Authorization: `Bearer ${OPENROUTER_KEY}` } }));
  expect(model.doGenerateCalls).toEqual([]);
  jar.set('api-key-openrouter', OPENROUTER_KEY);
  const setup = await getAiSetup();
  if (!setup.ok) throw new Error(setup.code);
  expect(setup.data.modelId).toBe('openrouter:z-ai/glm-5.3:free');
  expect(setup.data.modelGroups.map(({ models }) => models.map(({ cost }) => cost))).toEqual([['Free', 'Free', 'Free']]);
  expect(setup.data.keys.map(({ note }) => Boolean(note))).toEqual([true, false, false, false]);
});

test.each([
  [401, 'API_KEY_NOT_VALID'],
  [403, 'API_KEY_NOT_VALID'],
  [429, 'API_KEY_LIMIT'],
  [500, 'API_KEY_NOT_CHECKED'],
])('an OpenRouter key is not saved when the check answers %i', async (status, code) => {
  keyCheckAnswers(status);
  const result = await saveApiKey({ provider: 'openrouter', apiKey: OPENROUTER_KEY });
  expect(result).toMatchObject({ ok: false, code });
  expect(JSON.stringify(result)).not.toContain('internal detail');
  expect(setCookies).toEqual([]);
});

test('a key of another provider is not sent anywhere', async () => {
  const model = failing(new Error('called'));
  provider.model = model;
  expect(await saveApiKey({ provider: 'openai', apiKey: ANTHROPIC_KEY })).toMatchObject({ code: 'API_KEY_NOT_VALID' });
  expect(model.doGenerateCalls).toEqual([]);
});

test('refused keys and reached limits are recognised, also after retries', () => {
  const retried = (status: number) => new RetryError({ message: 'retried', reason: 'maxRetriesExceeded', errors: [callError(status)] });
  expect([401, 403, 429, 500].map((status) => isKeyRefused(callError(status)))).toEqual([true, true, false, false]);
  expect([402, 429, 401, 500].map((status) => isLimitReached(callError(status)))).toEqual([true, true, false, false]);
  expect(isKeyRefused(retried(401))).toBe(true);
  expect(isLimitReached(retried(429))).toBe(true);
  expect(isKeyRefused(callError(400, 'API_KEY_INVALID'))).toBe(true);
  expect(isLimitReached(callError(400, 'Your credit balance is too low'))).toBe(true);
  expect(isKeyRefused(new Error('401'))).toBe(false);
});

test.each([
  ['the shared pool of a free model', 429, BUSY_MODEL_BODY, true],
  ['an upstream provider', 429, openRouterError({ error_type: 'rate_limit_exceeded', provider_code: 429 }), true],
  ['an overloaded provider', 503, openRouterError({ error_type: 'provider_overloaded' }), true],
  ['the free requests of the day', 429, DAILY_LIMIT_BODY, false],
  ['the limit of a new account', 429, openRouterError({ limit_source: 'openrouter_new_account' }), false],
  ['the own provider key of the user', 429, openRouterError({ is_byok: true, provider_code: 429 }), false],
  ['a body that is not JSON', 429, 'internal detail', false],
  ['a body of another provider', 429, '{"error":{"message":"Rate limit reached","type":"requests"}}', false],
  ['no credit', 402, openRouterError({ limit_source: 'openrouter_credits' }), false],
])('a busy model is told apart from a limit of the key: %s', (_, status, body, busy) => {
  expect(isModelBusy(callError(status, body))).toBe(busy);
  expect(isLimitReached(callError(status, body))).toBe(!busy && status !== 503);
});

const [[, GOOGLE_KEY], [, NEW_GOOGLE_KEY]] = FAKE_KEYS;

test.each([GOOGLE_KEY, NEW_GOOGLE_KEY])('a Google key is checked without asking a model, and never sent in the address (%#)', async (apiKey) => {
  const model = failing(callError(503, GOOGLE_BUSY_BODY));
  provider.model = model;
  const request = keyCheckAnswers(200);
  expect(await saveApiKey({ provider: 'google', apiKey })).toMatchObject({ ok: true });
  expect(request).toHaveBeenCalledExactlyOnceWith('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', expect.objectContaining({ headers: { 'x-goog-api-key': apiKey } }));
  expect(model.doGenerateCalls).toEqual([]);
});

test.each([
  ...GOOGLE_REFUSED_KEYS.map(([status, body]) => [status, body, 'API_KEY_NOT_VALID'] as const),
  [429, GOOGLE_NO_FREE_QUOTA_BODY, 'API_KEY_LIMIT'] as const,
  [503, GOOGLE_BUSY_BODY, 'API_KEY_NOT_CHECKED'] as const,
])('a Google key is not saved when the check answers %i', async (status, body, code) => {
  keyCheckAnswers(status, body);
  expect(await saveApiKey({ provider: 'google', apiKey: GOOGLE_KEY })).toMatchObject({ ok: false, code });
  expect(setCookies).toEqual([]);
});

test.each([
  ['openai', OPENAI_KEY, 503, OPENAI_BUSY_BODY],
  ['anthropic', ANTHROPIC_KEY, 529, ANTHROPIC_BUSY_BODY],
] as const)('a %s key is saved when its model is busy', async (name, apiKey, status, body) => {
  provider.model = failing(callError(status, body));
  expect(await saveApiKey({ provider: name, apiKey })).toMatchObject({ ok: true });
  expect(setCookies.map((cookie) => cookie.name)).toContain(`api-key-${name}`);
});

test.each([
  ['Google 503', callError(503, GOOGLE_BUSY_BODY), true],
  ['OpenAI 503', callError(503, OPENAI_BUSY_BODY), true],
  ['Anthropic 529', callError(529, ANTHROPIC_BUSY_BODY), true],
  ['Google without free quota', callError(429, GOOGLE_NO_FREE_QUOTA_BODY), false],
  ['OpenRouter without a provider for the request', callError(503, openRouterError({}, 503), `${aiSettings.openRouter.apiUrl}/chat/completions`), false],
])('an overloaded model is recognised: %s', (_, error, busy) => {
  expect(isModelBusy(error)).toBe(busy);
});
