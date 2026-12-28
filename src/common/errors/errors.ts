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
