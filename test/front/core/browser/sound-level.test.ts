import { expect, test } from 'vitest';
import { soundLevel } from '@/front/core/browser/sound-level';

const tone = (loudness: number) => Float32Array.from({ length: 2048 }, (_, at) => loudness * Math.sin(at / 5));

test('silence is 0, louder sound is higher, and the loudest sound stays at 1', () => {
  expect(soundLevel(new Float32Array(2048))).toBe(0);
  expect(soundLevel(tone(0.05))).toBeGreaterThan(0.2);
  expect(soundLevel(tone(0.2))).toBeGreaterThan(soundLevel(tone(0.05)));
  expect(soundLevel(tone(1))).toBe(1);
});
