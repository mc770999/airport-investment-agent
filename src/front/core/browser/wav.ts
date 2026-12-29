const HEADER_BYTES = 44;
const SAMPLE_BYTES = 2;

export function encodeWav(samples: Float32Array, sampleRateHz: number) {
  const dataBytes = samples.length * SAMPLE_BYTES;
  const view = new DataView(new ArrayBuffer(HEADER_BYTES + dataBytes));
  const writeText = (offset: number, text: string) => [...text].forEach((letter, i) => view.setUint8(offset + i, letter.charCodeAt(0)));

  writeText(0, 'RIFF');
  view.setUint32(4, HEADER_BYTES - 8 + dataBytes, true);
  writeText(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRateHz, true);
  view.setUint32(28, sampleRateHz * SAMPLE_BYTES, true);
  view.setUint16(32, SAMPLE_BYTES, true);
  view.setUint16(34, SAMPLE_BYTES * 8, true);
  writeText(36, 'data');
  view.setUint32(40, dataBytes, true);
  samples.forEach((sample, i) => view.setInt16(HEADER_BYTES + i * SAMPLE_BYTES, Math.max(-1, Math.min(1, sample)) * 0x7fff, true));
  return view.buffer;
}

export async function toWav(recording: Blob, sampleRateHz: number) {
  const decoder = new OfflineAudioContext(1, 1, sampleRateHz);
  const decoded = await decoder.decodeAudioData(await recording.arrayBuffer());
  return encodeWav(decoded.getChannelData(0), sampleRateHz);
}
