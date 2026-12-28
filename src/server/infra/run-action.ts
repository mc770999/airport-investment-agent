import { unstable_rethrow } from 'next/navigation';
import type { z } from 'zod';
import { type ActionResult, failureOf } from '@/common/errors/action-result';
import { ERROR_CODES } from '@/common/errors/codes';
import { InvalidInputError } from '@/common/errors/errors';

export function runAction<Schema extends z.ZodType, Result>(name: string, schema: Schema, work: (input: z.output<Schema>) => Promise<Result>) {
  return async (input: z.input<Schema>): Promise<ActionResult<Result>> => {
    try {
      const checked = schema.safeParse(input);
      if (!checked.success) throw new InvalidInputError();
      return { ok: true, data: await work(checked.data) };
    } catch (error) {
      unstable_rethrow(error);
      const failure = failureOf(error);
      if (ERROR_CODES[failure.code] === 'internal') console.error(`[${name}] ${failure.code}`, error);
      return failure;
    }
  };
}
