import 'server-only';
import type { ApiKey } from '@/common/schemas/api-key-schema';

const GOOGLE_KEY = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

export const serverKey: ApiKey | undefined = GOOGLE_KEY ? { provider: 'google', apiKey: GOOGLE_KEY } : undefined;
