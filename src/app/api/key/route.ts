import { z } from 'zod';
import { KEY_PATTERN } from '@/common/data/gemini-key';
import { googleAcceptsKey, removeGeminiKey, saveGeminiKey } from '@/server/modules/gemini-key/public';

const keyForm = z.object({ key: z.string().trim().regex(new RegExp(`^(?:${KEY_PATTERN.source})$`)) });
const NOT_VALID = 'This key does not work. Check that you copied all of it.';

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.includes('application/json')) return new Response(null, { status: 415 });

  const form = keyForm.safeParse(await request.json().catch(() => null));
  if (!form.success) return new Response(NOT_VALID, { status: 400 });

  try {
    if (!(await googleAcceptsKey(form.data.key))) return new Response(NOT_VALID, { status: 400 });
  } catch {
    return new Response('Google could not be reached to check the key. Try again.', { status: 502 });
  }

  await saveGeminiKey(form.data.key);
  return new Response(null, { status: 204 });
}

export async function DELETE() {
  await removeGeminiKey();
  return new Response(null, { status: 204 });
}
