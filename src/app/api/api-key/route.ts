import { API_KEY_LIMIT } from '@/common/data/ai-providers';
import { apiKeySchema } from '@/common/schemas/api-key-schema';
import { removeApiKeyCookie, saveApiKeyCookie } from '@/server/infra/ai/api-key-cookie';
import { isKeyRefused, isLimitReached } from '@/server/infra/ai/api-key-errors';
import { checkApiKey } from '@/server/infra/ai/check-api-key';

const NOT_VALID = 'This key does not work. Check the provider and that you copied all of the key.';
const NOT_CHECKED = 'The key could not be checked. Try again.';

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.includes('application/json')) return new Response(null, { status: 415 });

  const form = apiKeySchema.safeParse(await request.json().catch(() => null));
  if (!form.success) return new Response(NOT_VALID, { status: 400 });

  try {
    await checkApiKey(form.data);
  } catch (error) {
    if (isKeyRefused(error)) return new Response(NOT_VALID, { status: 400 });
    if (isLimitReached(error)) return new Response(API_KEY_LIMIT, { status: 400 });
    return new Response(NOT_CHECKED, { status: 502 });
  }

  await saveApiKeyCookie(form.data);
  return new Response(null, { status: 204 });
}

export async function DELETE() {
  await removeApiKeyCookie();
  return new Response(null, { status: 204 });
}
