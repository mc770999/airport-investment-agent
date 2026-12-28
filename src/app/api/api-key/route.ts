import { getAiSetup, removeApiKey, saveApiKey } from '@/server/infra/ai/api-key-actions';
import { actionResponse, jsonBody } from '@/server/infra/http';

export async function GET() {
  return actionResponse(await getAiSetup());
}

export async function POST(request: Request) {
  return actionResponse(await saveApiKey(await jsonBody(request)));
}

export async function DELETE(request: Request) {
  return actionResponse(await removeApiKey(await jsonBody(request)));
}
