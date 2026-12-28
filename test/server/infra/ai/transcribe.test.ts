import { MockTranscriptionModelV4 } from 'ai/test';
import { beforeEach, expect, test, vi } from 'vitest';
import { callError } from '../../../call-error';
import { jar } from '../../../cookies';
import { ANTHROPIC_KEY, FAKE_KEYS, OPENAI_KEY } from '../../../fake-keys';
import { voiceSettings } from '@/common/data/config';
import { getAiSetup } from '@/server/infra/ai/api-key-actions';
import { aiSettings } from '@/server/infra/ai/config';
import { transcribeRecording } from '@/server/infra/ai/transcribe';
import { encodeWav } from '@/front/core/browser/wav';

const provider = vi.hoisted(() => ({ model: undefined as unknown, asked: [] as string[], keys: [] as string[] }));
const site = vi.hoisted(() => ({ voiceKey: undefined as { provider: 'google'; apiKey: string } | undefined }));

vi.mock('@/server/infra/ai/voice-key', () => site);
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
const send = (audio = wav()) => transcribeRecording({ audio, signal: new AbortController().signal });

beforeEach(() => {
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
  expect(await getAiSetup()).toMatchObject({ data: { canRecord: false } });
  jar.set('api-key-anthropic', ANTHROPIC_KEY);
  expect(await getAiSetup()).toMatchObject({ data: { canRecord: false } });
  expect(await send()).toMatchObject({ code: 'API_KEY_NEEDED' });
  jar.set('api-key-openai', OPENAI_KEY);
  expect(await getAiSetup()).toMatchObject({ data: { canRecord: true } });
});

test('a file that is too large or not WAV is not sent to the provider', async () => {
  jar.set('api-key-openai', OPENAI_KEY);
  const tooLarge = new Uint8Array(aiSettings.transcription.maxAudioBytes + 1);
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
  expect(await getAiSetup()).toMatchObject({ data: { canRecord: true, modelGroups: [], modelId: undefined } });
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
