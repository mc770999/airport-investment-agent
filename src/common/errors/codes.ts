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
  FILE_LIMIT_REACHED: 'validation',
  RESULT_NOT_FOUND: 'notFound',
  NO_SPEECH_HEARD: 'validation',
  VOICE_LIMIT: 'validation',
  VOICE_DAILY_LIMIT: 'validation',
  TRANSCRIPTION_FAILED: 'internal',
  AIRPORT_DATA_MISSING: 'internal',
  AIRPORT_NOT_FOUND: 'notFound',
  LONG_FLIGHT_DISTANCE_NOT_ALLOWED: 'validation',
  CONGESTION_DATA_MISSING: 'internal',
  SAME_AIRPORT: 'validation',
  INVALID_RESULT: 'internal',
  UNEXPECTED: 'internal',
} as const;

export type ErrorCode = keyof typeof ERROR_CODES;
export type ErrorGroup = (typeof ERROR_CODES)[ErrorCode];
