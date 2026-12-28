import { z } from 'zod';
import { AI_PROVIDER } from '@/common/data/ai-provider';
import { removeApiKeyCookie, saveApiKeyCookie } from '@/server/infra/ai/api-key-cookie';
import { providerAcceptsKey } from '@/server/infra/ai/provider';

const apiKeyForm = z.object({ apiKey: z.string().trim().regex(new RegExp(`^(?:${AI_PROVIDER.keyPattern.source})$`)) });
const NOT_VALID = 'This key does not work. Check that you copied all of it.';
const NOT_CHECKED = `${AI_PROVIDER.name} could not be reached to check the key. Try again.`;

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.includes('application/json')) return new Response(null, { status: 415 });

  const form = apiKeyForm.safeParse(await request.json().catch(() => null));
  if (!form.success) return new Response(NOT_VALID, { status: 400 });

  try {
    if (!(await providerAcceptsKey(form.data.apiKey))) return new Response(NOT_VALID, { status: 400 });
  } catch {
    return new Response(NOT_CHECKED, { status: 502 });
  }

  await saveApiKeyCookie(form.data.apiKey);
  return new Response(null, { status: 204 });
}

export async function DELETE() {
  await removeApiKeyCookie();
  return new Response(null, { status: 204 });
}
