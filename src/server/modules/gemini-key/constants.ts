export const KEY_COOKIE = 'gemini-key';
export const KEY_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api',
  maxAge: 60 * 60 * 24 * 30,
} as const;

export const KEY_CHECK_URL = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1';
export const KEY_CHECK_TIMEOUT_MS = 10_000;
