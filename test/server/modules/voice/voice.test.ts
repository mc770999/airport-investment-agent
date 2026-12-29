import { MockTranscriptionModelV4 } from 'ai/test';
import { beforeEach, expect, test, vi } from 'vitest';
import { callError } from '../../../call-error';
import { jar } from '../../../cookies';
import { ANTHROPIC_KEY, FAKE_KEYS, OPENAI_KEY } from '../../../fake-keys';
import { voiceSettings } from '@/common/data/config';
import { getAiSetup } from '@/server/infra/ai/api-key-actions';
import { db } from '@/server/db';
import { visitorSettings } from '@/server/infra/config';
import { conversations, users } from '@/server/modules/conversations/tables';
import { transcribeRecording } from '@/server/modules/voice/action';
import { voiceServiceSettings } from '@/server/modules/voice/config';
import { voiceUses } from '@/server/modules/voice/tables';
import { encodeWav } from '@/front/core/browser/wav';

const provider = vi.hoisted(() => ({ model: undefined as unknown, asked: [] as string[], keys: [] as string[] }));
const site = vi.hoisted(() => ({ voiceKey: undefined as { provider: 'google'; apiKey: string } | undefined }));

vi.mock('@/server/infra/ai/voice-key', () => site);
vi.mock('@/server/db', async () => ({ db: await (await import('../../../database')).createTestDatabase() }));
vi.mock('next/headers', async () => await import('../../../cookies'));
vi.mock('@/server/infra/ai/models', () => ({
  createTranscriptionModel: ({ apiKey }: { apiKey: string }, modelId: string) => {
    provider.keys.push(apiKey);
    provider.asked.push(modelId);
    return provider.model;
  },
}));

const hearing = (text: string) =>
  new MockTranscriptionModelV4({
    doGenerate: async () => ({ text, segments: [], language: undefined, durationInSeconds: undefined, warnings: [], response: { timestamp: new Date(0), modelId: 'mock', headers: {} } }),
  });

const failing = (error: Error) =>
  new MockTranscriptionModelV4({
    doGenerate: async () => {
      throw error;
    },
  });

const wav = (seconds = 1) => new Uint8Array(encodeWav(new Float32Array(voiceSettings.recording.sampleRateHz * seconds), voiceSettings.recording.sampleRateHz));
const send = (audio = wav(), address = '192.0.2.1') => transcribeRecording({ audio, address, signal: new AbortController().signal });

beforeEach(async () => {
  vi.useRealTimers();
  await db.delete(voiceUses);
  await db.delete(users);
  jar.clear();
  provider.asked = [];
  provider.keys = [];
  site.voiceKey = undefined;
  provider.model = hearing(' Is LA more congested? ');
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

test('a recording of the longest allowed time becomes text', async () => {
  jar.set('api-key-openai', OPENAI_KEY);
  expect(await send(wav(voiceSettings.recording.maxDurationMs / 1000))).toEqual({ ok: true, data: { text: 'Is LA more congested?' } });
});

test('the provider of the chosen chat model is used, or another one that can transcribe', async () => {
  jar.set('api-key-google', FAKE_KEYS[0][1]);
  jar.set('api-key-openai', OPENAI_KEY);
  jar.set('api-key-anthropic', ANTHROPIC_KEY);
  jar.set('ai-model', 'openai:gpt-6.2-sol');
  await send();
  jar.set('ai-model', 'anthropic:claude-sonnet-5-6');
  await send();
  expect(provider.asked).toEqual(['openai:gpt-4o-mini-transcribe', 'google:gemini-transcribe-1']);
});

test('recording is offered only with a key that can transcribe', async () => {
  expect(await getAiSetup()).toMatchObject({ data: { voiceNote: undefined } });
  jar.set('api-key-anthropic', ANTHROPIC_KEY);
  expect(await getAiSetup()).toMatchObject({ data: { voiceNote: undefined } });
  expect(await send()).toMatchObject({ code: 'API_KEY_NEEDED' });
  jar.set('api-key-openai', OPENAI_KEY);
  expect(await getAiSetup()).toMatchObject({ data: { voiceNote: expect.stringContaining('sent to OpenAI') } });
});

test('a file that is too large or not WAV is not sent to the provider', async () => {
  jar.set('api-key-openai', OPENAI_KEY);
  const tooLarge = new Uint8Array(voiceServiceSettings.transcription.maxAudioBytes + 1);
  tooLarge.set(wav().subarray(0, 44));
  expect(await send(tooLarge)).toMatchObject({ code: 'INVALID_INPUT' });
  expect(await send(new TextEncoder().encode('not audio'))).toMatchObject({ code: 'INVALID_INPUT' });
  expect(provider.asked).toEqual([]);
});

test.each([
  [hearing(''), 'NO_SPEECH_HEARD'],
  [failing(callError(401)), 'API_KEY_NOT_VALID'],
  [failing(callError(429)), 'API_KEY_LIMIT'],
  [failing(callError(500)), 'TRANSCRIPTION_FAILED'],
  [failing(callError(503)), 'TRANSCRIPTION_FAILED'],
])('each failure has its own code (%#)', async (model, code) => {
  jar.set('api-key-openai', OPENAI_KEY);
  provider.model = model;
  const result = await send();
  expect(result).toMatchObject({ ok: false, code });
  expect(JSON.stringify(result)).not.toContain('internal detail');
});

const SITE_KEY = FAKE_KEYS[1][1];

test('with a site key everyone can speak, and an own key that can transcribe is used first', async () => {
  site.voiceKey = { provider: 'google', apiKey: SITE_KEY };
  expect(await getAiSetup()).toMatchObject({ data: { voiceNote: expect.stringContaining('sent to Google'), modelGroups: [], modelId: undefined } });
  expect(await send()).toMatchObject({ ok: true });
  jar.set('api-key-anthropic', ANTHROPIC_KEY);
  expect(await send()).toMatchObject({ ok: true });
  jar.set('api-key-openai', OPENAI_KEY);
  expect(await send()).toMatchObject({ ok: true });
  expect(provider.keys).toEqual([SITE_KEY, SITE_KEY, OPENAI_KEY]);
  expect(JSON.stringify(await getAiSetup())).not.toContain(SITE_KEY);
});

test.each([[429, 'VOICE_LIMIT'], [401, 'TRANSCRIPTION_FAILED'], [500, 'TRANSCRIPTION_FAILED']])('a site key answering %i never blames the key of the user', async (status, code) => {
  site.voiceKey = { provider: 'google', apiKey: SITE_KEY };
  provider.model = failing(callError(status));
  expect(await send()).toMatchObject({ ok: false, code });
});

test('the site key has a daily limit for each address, which an own key does not have', async () => {
  site.voiceKey = { provider: 'google', apiKey: SITE_KEY };
  const { maxUsesPerDay } = voiceServiceSettings.siteKey;
  const results = await Promise.all(Array.from({ length: maxUsesPerDay + 1 }, () => send()));
  expect(results.filter(({ ok }) => ok).length).toBe(maxUsesPerDay);
  expect(await send()).toMatchObject({ code: 'VOICE_DAILY_LIMIT' });
  expect(await send(wav(), '192.0.2.2')).toMatchObject({ ok: true });
  expect(JSON.stringify(await db.select().from(voiceUses))).not.toContain('192.0.2');

  jar.set('api-key-openai', OPENAI_KEY);
  expect(await send()).toMatchObject({ ok: true });
  jar.clear();
  vi.useFakeTimers({ now: Date.now() + 24 * 60 * 60 * 1000, toFake: ['Date'] });
  expect(await send()).toMatchObject({ ok: true });
  expect(await db.select().from(voiceUses)).toMatchObject([{ uses: 1 }]);
});

const { maxUsesPerDay } = voiceServiceSettings.siteKey;
const useSiteKey = () => {
  site.voiceKey = { provider: 'google', apiKey: SITE_KEY };
};
const userInCookie = () => jar.get(visitorSettings.cookie.name)!;
const comeAs = (userId: string) => jar.set(visitorSettings.cookie.name, userId);
const sendTimes = async (times: number) => {
  for (let time = 0; time < times; time++) await send();
};

test('a first-time visitor without a conversation can record, and the use is saved for that user', async () => {
  useSiteKey();
  expect(await send()).toMatchObject({ ok: true });
  expect(await db.select().from(users)).toMatchObject([{ id: userInCookie() }]);
  expect(await db.select().from(voiceUses)).toMatchObject([{ userId: userInCookie(), uses: 1 }]);
  expect(await db.select().from(conversations)).toEqual([]);
});

test('a new cookie from the same address does not get more uses', async () => {
  useSiteKey();
  await sendTimes(maxUsesPerDay);
  const first = userInCookie();
  jar.clear();
  expect(await send()).toMatchObject({ code: 'VOICE_DAILY_LIMIT' });
  expect(userInCookie()).not.toBe(first);
  expect(await db.select().from(voiceUses)).toMatchObject([{ userId: first, uses: maxUsesPerDay }]);
});

test('users at one address share its limit, also when they record at the same time', async () => {
  useSiteKey();
  const [first, second] = [crypto.randomUUID(), crypto.randomUUID()];
  comeAs(first);
  await sendTimes(maxUsesPerDay - 5);
  comeAs(second);
  const results = await Promise.all(Array.from({ length: 10 }, () => send()));
  expect(results.filter(({ ok }) => ok).length).toBe(5);
  comeAs(first);
  expect(await send()).toMatchObject({ code: 'VOICE_DAILY_LIMIT' });
  const saved = await db.select().from(voiceUses);
  expect(Object.fromEntries(saved.map(({ userId, uses }) => [userId, uses]))).toEqual({ [first]: maxUsesPerDay - 5, [second]: 5 });
  expect(await send(wav(), '192.0.2.2')).toMatchObject({ ok: true });
});

test('deleting a user deletes the uses of that user', async () => {
  useSiteKey();
  await send();
  await db.delete(users);
  expect(await db.select().from(voiceUses)).toEqual([]);
});

test('with an own key no use and no user is saved', async () => {
  useSiteKey();
  jar.set('api-key-openai', OPENAI_KEY);
  expect(await send()).toMatchObject({ ok: true });
  expect(await db.select().from(voiceUses)).toEqual([]);
  expect(await db.select().from(users)).toEqual([]);
  expect(userInCookie()).toBeUndefined();
});

test('the network address is in no saved row', async () => {
  useSiteKey();
  await send();
  expect(JSON.stringify([await db.select().from(users), await db.select().from(voiceUses)])).not.toContain('192.0.2');
});
