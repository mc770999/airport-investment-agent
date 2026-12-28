import { unstable_rethrow } from 'next/navigation';
import type { z } from 'zod';
import { type ActionResult, failureOf } from '@/common/errors/action-result';
import { ERROR_CODES } from '@/common/errors/codes';
import { InvalidInputError } from '@/common/errors/errors';

export async function runSafely<Result>(name: string, work: () => Promise<Result>): Promise<ActionResult<Result>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    unstable_rethrow(error);
    const failure = failureOf(error);
    if (ERROR_CODES[failure.code] === 'internal') console.error(`[${name}] ${failure.code}`, error);
    return failure;
  }
}

export const runAction = <Schema extends z.ZodType, Result>(name: string, schema: Schema, work: (input: z.output<Schema>) => Promise<Result>) => (input: z.input<Schema>) =>
  runSafely(name, async () => {
    const checked = schema.safeParse(input);
    if (!checked.success) throw new InvalidInputError();
    return work(checked.data);
  });
