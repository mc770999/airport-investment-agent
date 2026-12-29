import { unstable_rethrow } from 'next/navigation';
import type { z } from 'zod';
import { type ActionResult, failureOf } from '@/common/errors/action-result';
import { ERROR_CODES } from '@/common/errors/codes';
import { InvalidInputError, InvalidResultError } from '@/common/errors/errors';

async function runSafely<Result>(name: string, work: () => Promise<Result>): Promise<ActionResult<Result>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    unstable_rethrow(error);
    const failure = failureOf(error);
    if (ERROR_CODES[failure.code] === 'internal') console.error(`[${name}] ${failure.code}`, error);
    return failure;
  }
}

export const runAction = <Input extends z.ZodType, Output extends z.ZodType>(name: string, schema: { input: Input; output: Output }, work: (input: z.output<Input>) => Promise<z.input<Output>>) => (input: z.input<Input>) =>
  runSafely(name, async () => {
    const checked = schema.input.safeParse(input);
    if (!checked.success) throw new InvalidInputError();
    const result = schema.output.safeParse(await work(checked.data));
    if (!result.success) throw new InvalidResultError({ cause: result.error });
    return result.data;
  });
