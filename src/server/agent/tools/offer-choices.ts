import 'server-only';
import { tool } from 'ai';
import { z } from 'zod';
import type { ActionResult } from '@/common/errors/action-result';
import messages from '@/common/messages/en.json';
import type { ChoicesResult } from '@/common/schemas/tool-result-schema';
import { agentSettings } from '../config';

const { description, input: text } = messages.tools.offerChoices;
const { minChoices, maxChoices, maxTitleCharacters, maxChoiceCharacters } = agentSettings.choices;

const choice = z.string().trim().min(1).max(maxChoiceCharacters);

export const offerChoicesTool = tool({
  description,
  inputSchema: z.object({
    title: z.string().trim().min(1).max(maxTitleCharacters).describe(text.title),
    choices: z.array(choice).min(minChoices).max(maxChoices).refine((choices) => new Set(choices).size === choices.length, text.different).describe(text.choices),
    openChoice: choice.optional().describe(text.openChoice),
  }),
  execute: async (input): Promise<ActionResult<ChoicesResult>> => ({ ok: true, data: { kind: 'choices', ...input } }),
});
