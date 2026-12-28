import { beforeEach, expect, test, vi } from 'vitest';
import { z } from 'zod';
import { ConversationNotFoundError } from '@/common/errors/errors';
import { actionResponse, jsonBody } from '@/server/infra/http';
import { runAction } from '@/server/infra/run-action';

const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
beforeEach(() => log.mockClear());

const action = (work: (input: string) => Promise<string>) => runAction('test', { input: z.string().max(5), output: z.string().min(1) }, work);
const failWith = (error: Error) =>
  action(async () => {
    throw error;
  })('a');

test('a valid input gives the result', async () => {
  expect(await action(async (input) => input)('a')).toEqual({ ok: true, data: 'a' });
});

test('invalid input never reaches the work', async () => {
  const work = vi.fn(async (input: string) => input);
  expect(await action(work)('too long')).toEqual({ ok: false, code: 'INVALID_INPUT', canRetry: false });
  expect(work).not.toHaveBeenCalled();
  expect(log).not.toHaveBeenCalled();
});

test('a wrong result never reaches the caller, and is logged', async () => {
  expect(await action(async () => '')('a')).toEqual({ ok: false, code: 'INVALID_RESULT', canRetry: true });
  expect(log).toHaveBeenCalledWith('[test] INVALID_RESULT', expect.objectContaining({ cause: expect.any(z.ZodError) }));
});

test('a result has only the fields of its schema', async () => {
  const withSecret = { name: 'Boston', secret: 'x' };
  const read = runAction('test', { input: z.void(), output: z.object({ name: z.string() }) }, async () => withSecret);
  expect(await read()).toEqual({ ok: true, data: { name: 'Boston' } });
});

test('a known error gives its code and is not logged', async () => {
  const result = await failWith(new ConversationNotFoundError({ cause: 'secret table' }));
  expect(result).toEqual({ ok: false, code: 'CONVERSATION_NOT_FOUND', canRetry: false });
  expect(actionResponse(result).status).toBe(404);
  expect(log).not.toHaveBeenCalled();
});

test('an unexpected error is logged, and no detail of it reaches the caller', async () => {
  const error = new Error('password of the database');
  const result = await failWith(error);
  expect(result).toEqual({ ok: false, code: 'UNEXPECTED', canRetry: true });
  const response = actionResponse(result);
  expect(response.status).toBe(500);
  expect(await response.text()).not.toContain('password');
  expect(log).toHaveBeenCalledWith('[test] UNEXPECTED', error);
});

test('only a JSON body is read', async () => {
  const body = (type: string, text: string) => jsonBody(new Request('http://site.invalid', { method: 'POST', headers: { 'content-type': type }, body: text }));
  expect(await body('application/json', '{"a":1}')).toEqual({ a: 1 });
  expect(await body('application/json', '{broken')).toBeNull();
  expect(await body('text/plain', '{"a":1}')).toBeNull();
});
