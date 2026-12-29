import 'server-only';
import { tool } from 'ai';
import { z } from 'zod';
import type { ActionResult } from '@/common/errors/action-result';
import { fillText } from '@/common/lib/fill-text';
import { count, decimal } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import { chosenLongFlightRulesSchema, longFlightRulesSchema } from '@/common/schemas/long-flight-schema';
import type { LongFlightRulesChange } from '@/common/types/long-flight';
import type { LongFlightRulesResult } from '@/common/types/tool-result';
import { setLongFlightRules } from '@/server/modules/airports/action';

const { description, result: text } = messages.tools.setLongFlightRules;
const { typesInText } = messages.tools.longFlightShare;

function rulesText({ rules, fromHours, milesPerHour }: LongFlightRulesChange) {
  const values = { miles: count(rules.minMiles), flights: typesInText[rules.flights], speed: count(milesPerHour) };
  if (fromHours === undefined) return fillText(text.rules, values);
  return fillText(text.converted, { ...values, hours: fromHours === 1 ? text.oneHour : fillText(text.hours, { count: decimal(fromHours) }) });
}

export const setLongFlightRulesTool = tool({
  description,
  inputSchema: chosenLongFlightRulesSchema,
  contextSchema: z.object({ rules: longFlightRulesSchema.optional() }),
  execute: async (asked, { context }): Promise<ActionResult<LongFlightRulesResult>> => {
    const result = await setLongFlightRules({ asked, current: context.rules });
    return result.ok ? { ok: true, data: { kind: 'longFlightRules', rules: result.data.rules, text: rulesText(result.data) } } : result;
  },
});
