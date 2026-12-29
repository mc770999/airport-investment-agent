import { expect, test } from 'vitest';
import { encodeWav } from '@/front/core/browser/wav';

test('samples become a mono 16-bit WAV file, and loud samples are cut to the limit', () => {
  const view = new DataView(encodeWav(new Float32Array([0, 1, -1, 2]), 16_000));
  const text = (start: number, length: number) => String.fromCharCode(...new Uint8Array(view.buffer, start, length));
  expect([text(0, 4), text(8, 8), text(36, 4)]).toEqual(['RIFF', 'WAVEfmt ', 'data']);
  expect([view.getUint32(4, true), view.getUint32(40, true), view.byteLength]).toEqual([44, 8, 52]);
  expect([view.getUint16(22, true), view.getUint32(24, true), view.getUint32(28, true), view.getUint16(34, true)]).toEqual([1, 16_000, 32_000, 16]);
  expect([44, 46, 48, 50].map((at) => view.getInt16(at, true))).toEqual([0, 32_767, -32_767, 32_767]);
});
