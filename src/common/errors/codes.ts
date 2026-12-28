export const ERROR_CODES = {
  API_KEY_NEEDED: 'unauthorized',
  CONVERSATION_NOT_FOUND: 'notFound',
  INVALID_INPUT: 'validation',
  API_KEY_NOT_VALID: 'validation',
  API_KEY_LIMIT: 'validation',
  API_KEY_NOT_CHECKED: 'internal',
  ANSWER_FAILED: 'internal',
  FILES_NOT_CONNECTED: 'internal',
  FILE_NOT_SAVED: 'internal',
  FILE_NOT_FOUND: 'notFound',
  UNEXPECTED: 'internal',
} as const;

export type ErrorCode = keyof typeof ERROR_CODES;
export type ErrorGroup = (typeof ERROR_CODES)[ErrorCode];
