import { APICallError } from 'ai';

export const callError = (statusCode: number, responseBody = '') =>
  new APICallError({ message: 'internal detail from the provider', url: 'https://provider.invalid', requestBodyValues: {}, statusCode, responseBody, isRetryable: false });
