import type { ErrorCode } from './codes';

export abstract class AppError extends Error {
  protected constructor(readonly code: ErrorCode, options?: ErrorOptions) {
    super(code, options);
  }
}

export class ApiKeyNeededError extends AppError {
  constructor(options?: ErrorOptions) {
    super('API_KEY_NEEDED', options);
  }
}

export class ScheduleOnlyError extends AppError {
  constructor(options?: ErrorOptions) {
    super('SCHEDULE_ONLY', options);
  }
}

export class ConversationNotFoundError extends AppError {
  constructor(options?: ErrorOptions) {
    super('CONVERSATION_NOT_FOUND', options);
  }
}

export class InvalidInputError extends AppError {
  constructor(options?: ErrorOptions) {
    super('INVALID_INPUT', options);
  }
}

export class ApiKeyNotValidError extends AppError {
  constructor(options?: ErrorOptions) {
    super('API_KEY_NOT_VALID', options);
  }
}

export class ApiKeyLimitError extends AppError {
  constructor(options?: ErrorOptions) {
    super('API_KEY_LIMIT', options);
  }
}

export class ApiKeyNotCheckedError extends AppError {
  constructor(options?: ErrorOptions) {
    super('API_KEY_NOT_CHECKED', options);
  }
}

export class AnswerFailedError extends AppError {
  constructor(options?: ErrorOptions) {
    super('ANSWER_FAILED', options);
  }
}

export class ModelBusyError extends AppError {
  constructor(options?: ErrorOptions) {
    super('MODEL_BUSY', options);
  }
}

export class FilesNotConnectedError extends AppError {
  constructor(options?: ErrorOptions) {
    super('FILES_NOT_CONNECTED', options);
  }
}

export class FileNotSavedError extends AppError {
  constructor(options?: ErrorOptions) {
    super('FILE_NOT_SAVED', options);
  }
}

export class FileNotFoundError extends AppError {
  constructor(options?: ErrorOptions) {
    super('FILE_NOT_FOUND', options);
  }
}

export class NoSpeechHeardError extends AppError {
  constructor(options?: ErrorOptions) {
    super('NO_SPEECH_HEARD', options);
  }
}

export class TranscriptionFailedError extends AppError {
  constructor(options?: ErrorOptions) {
    super('TRANSCRIPTION_FAILED', options);
  }
}

export class VoiceLimitError extends AppError {
  constructor(options?: ErrorOptions) {
    super('VOICE_LIMIT', options);
  }
}

export class VoiceDailyLimitError extends AppError {
  constructor(options?: ErrorOptions) {
    super('VOICE_DAILY_LIMIT', options);
  }
}

export class AirportDataMissingError extends AppError {
  constructor(options?: ErrorOptions) {
    super('AIRPORT_DATA_MISSING', options);
  }
}

export class NewestMonthMissingError extends AppError {
  constructor(options?: ErrorOptions) {
    super('NEWEST_MONTH_MISSING', options);
  }
}

export class TrafficApiFailedError extends AppError {
  constructor(options?: ErrorOptions) {
    super('TRAFFIC_API_FAILED', options);
  }
}

export class InvalidResultError extends AppError {
  constructor(options?: ErrorOptions) {
    super('INVALID_RESULT', options);
  }
}

export class AirportNotFoundError extends AppError {
  constructor(options?: ErrorOptions) {
    super('AIRPORT_NOT_FOUND', options);
  }
}

export class LongFlightDistanceNotAllowedError extends AppError {
  constructor(options?: ErrorOptions) {
    super('LONG_FLIGHT_DISTANCE_NOT_ALLOWED', options);
  }
}

export class CongestionDataMissingError extends AppError {
  constructor(options?: ErrorOptions) {
    super('CONGESTION_DATA_MISSING', options);
  }
}

export class SameAirportError extends AppError {
  constructor(options?: ErrorOptions) {
    super('SAME_AIRPORT', options);
  }
}

export class FileLimitReachedError extends AppError {
  constructor(options?: ErrorOptions) {
    super('FILE_LIMIT_REACHED', options);
  }
}

export class ResultNotFoundError extends AppError {
  constructor(options?: ErrorOptions) {
    super('RESULT_NOT_FOUND', options);
  }
}

export class VeryFullLimitNotAllowedError extends AppError {
  constructor(options?: ErrorOptions) {
    super('VERY_FULL_LIMIT_NOT_ALLOWED', options);
  }
}

export class UnmetDemandNotEstimatedError extends AppError {
  constructor(options?: ErrorOptions) {
    super('UNMET_DEMAND_NOT_ESTIMATED', options);
  }
}
