export const ERROR_CODES = {
  API_KEY_NEEDED: 'unauthorized',
  SCHEDULE_ONLY: 'unauthorized',
  CONVERSATION_NOT_FOUND: 'notFound',
  INVALID_INPUT: 'validation',
  API_KEY_NOT_VALID: 'validation',
  API_KEY_LIMIT: 'validation',
  API_KEY_NOT_CHECKED: 'internal',
  ANSWER_FAILED: 'internal',
  NO_SPEECH_HEARD: 'validation',
  VOICE_LIMIT: 'validation',
  VOICE_DAILY_LIMIT: 'validation',
  TRANSCRIPTION_FAILED: 'internal',
  AIRPORT_DATA_MISSING: 'internal',
  NEWEST_MONTH_MISSING: 'internal',
  TRAFFIC_API_FAILED: 'internal',
  AIRPORT_NOT_FOUND: 'notFound',
  LONG_FLIGHT_DISTANCE_NOT_ALLOWED: 'validation',
  CONGESTION_DATA_MISSING: 'internal',
  SAME_AIRPORT: 'validation',
  VERY_FULL_LIMIT_NOT_ALLOWED: 'validation',
  UNMET_DEMAND_NOT_ESTIMATED: 'notFound',
  INVALID_RESULT: 'internal',
  UNEXPECTED: 'internal',
} as const;

export type ErrorCode = keyof typeof ERROR_CODES;
export type ErrorGroup = (typeof ERROR_CODES)[ErrorCode];
