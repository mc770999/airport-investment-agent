import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import { lastingSignal } from '@/server/infra/http';

setFlagsFromString('--expose_gc');
const cleanMemory: () => void = runInNewContext('gc');
const nextTurn = () => new Promise((done) => setTimeout(done, 1));

test('stop still works after the request is cleaned from memory', async () => {
  for (let round = 0; round < 20; round++) {
    const stop = new AbortController();
    const signal = lastingSignal(new Request('http://localhost/', { signal: stop.signal }));
    await nextTurn();
    cleanMemory();
    await nextTurn();
    stop.abort();
    expect(signal.aborted).toBe(true);
  }
});
