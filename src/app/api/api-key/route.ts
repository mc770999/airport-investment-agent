import messages from '@/common/messages/en.json';
import { apiKeySchema } from '@/common/schemas/api-key-schema';
import { removeApiKeyCookie, saveApiKeyCookie } from '@/server/infra/ai/api-key-cookie';
import { isKeyRefused, isLimitReached } from '@/server/infra/ai/api-key-errors';
import { checkApiKey } from '@/server/infra/ai/check-api-key';

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.includes('application/json')) return new Response(null, { status: 415 });

  const form = apiKeySchema.safeParse(await request.json().catch(() => null));
  if (!form.success) return new Response(messages.errors.keyNotValid, { status: 400 });

  try {
    await checkApiKey(form.data);
  } catch (error) {
    if (isKeyRefused(error)) return new Response(messages.errors.keyNotValid, { status: 400 });
    if (isLimitReached(error)) return new Response(messages.errors.keyLimit, { status: 400 });
    return new Response(messages.errors.keyNotChecked, { status: 502 });
  }

  await saveApiKeyCookie(form.data);
  return new Response(null, { status: 204 });
}

export async function DELETE() {
  await removeApiKeyCookie();
  return new Response(null, { status: 204 });
}
