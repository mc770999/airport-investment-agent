import 'server-only';
import type { ApiKey } from '@/common/schemas/api-key-schema';

const { VOICE_GEMINI_API_KEY } = process.env;

export const voiceKey: ApiKey | undefined = VOICE_GEMINI_API_KEY ? { provider: 'google', apiKey: VOICE_GEMINI_API_KEY } : undefined;
