export const FAKE_KEYS = [
  ['google', `AIza${'Fake1_'.repeat(5)}Fake1`],
  ['google', `AQ.${'Fake1.'.repeat(5)}`],
  ['openai', `sk-${'Fake1'.repeat(9)}`],
  ['openai', `sk-proj-${'Fake1_-a'.repeat(6)}`],
  ['openai', `sk-svcacct-${'Fake1'.repeat(9)}`],
  ['anthropic', `sk-ant-api03-${'Fake1-_b'.repeat(8)}`],
  ['openrouter', `sk-or-v1-${'fa1e'.repeat(16)}`],
] as const;

export const OPENAI_KEY = FAKE_KEYS[3][1];
export const ANTHROPIC_KEY = FAKE_KEYS[5][1];
export const OPENROUTER_KEY = FAKE_KEYS[6][1];
