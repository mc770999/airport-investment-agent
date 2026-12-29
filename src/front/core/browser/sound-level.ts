/** How loud the sound is, from 0 to 1. The square root makes normal speech easy to see. */
export function soundLevel(samples: Float32Array) {
  const power = samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length;
  return Math.min(1, 2 * Math.sqrt(Math.sqrt(power)));
}
