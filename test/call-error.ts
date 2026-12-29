import { APICallError } from 'ai';

export const callError = (statusCode: number, responseBody = '', url = 'https://provider.invalid') =>
  new APICallError({ message: 'internal detail from the provider', url, requestBodyValues: {}, statusCode, responseBody, isRetryable: false });
