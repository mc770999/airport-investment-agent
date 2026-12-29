import 'server-only';
import { tool } from 'ai';
import type { ActionResult } from '@/common/errors/action-result';
import { fillText } from '@/common/lib/fill-text';
import { percent as percentText } from '@/common/lib/number-text';
import messages from '@/common/messages/en.json';
import { chosenVeryFullLimitSchema } from '@/common/schemas/unmet-demand-schema';
import type { VeryFullLimitResult } from '@/common/types/tool-result';
import { setVeryFullLimit } from '@/server/modules/airports/action';

const { description, result: text } = messages.tools.setVeryFullLimit;

export const setVeryFullLimitTool = tool({
  description,
  inputSchema: chosenVeryFullLimitSchema,
  execute: async (asked): Promise<ActionResult<VeryFullLimitResult>> => {
    const result = await setVeryFullLimit(asked);
    return result.ok ? { ok: true, data: { kind: 'veryFullLimit', percent: result.data, text: fillText(text, { percent: percentText(result.data) }) } } : result;
  },
});
