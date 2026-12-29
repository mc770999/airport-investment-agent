import { expect, test } from 'vitest';
import { silenceSettings } from '@/front/core/browser/config';
import { trackVoice, watchSilence } from '@/front/core/browser/silence';

const { check, afterSpeech, noSpeech } = silenceSettings;
const NOISE = 0.3;
const WORD = 0.8;

function listen(levelAt: (ms: number) => number, untilMs = 30_000) {
  const voiceStrength = trackVoice();
  const checkSilence = watchSilence();
  for (let ms = 0; ms <= untilMs; ms += check.everyMs) {
    const state = checkSilence(voiceStrength(levelAt(ms)), ms);
    if (state !== 'listening') return { state, ms };
  }
  return { state: 'listening', ms: untilMs };
}

test.each([['a quiet room', 0.02], ['background noise', NOISE]])('it stops after the last word in %s', (_, quiet) => {
  const { state, ms } = listen((at) => (at >= 1000 && at < 4000 ? WORD : quiet));
  expect(state).toBe('finished');
  expect(ms - 4000).toBeGreaterThan(afterSpeech.stopsAfterMs - 2 * check.everyMs);
  expect(ms - 4000).toBeLessThan(afterSpeech.stopsAfterMs + 2 * check.everyMs);
});

test('a short pause between words does not stop it', () => {
  expect(listen((at) => (at % 2500 < 1000 ? WORD : NOISE)).state).toBe('listening');
});

test.each([0.02, NOISE])('it stops without a recording when nobody speaks (%f)', (quiet) => {
  expect(listen(() => quiet)).toEqual({ state: 'nothing heard', ms: noSpeech.stopsAfterMs });
});

test('lines are drawn only for the voice, not for background noise', () => {
  const voiceStrength = trackVoice();
  expect([NOISE, WORD, NOISE, 0].map((level) => voiceStrength(level) > 0)).toEqual([false, true, false, false]);
});
