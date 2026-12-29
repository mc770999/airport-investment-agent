const googleError = (code: number, status: string, reason?: string) =>
  JSON.stringify({ error: { code, message: 'internal detail', status, details: reason ? [{ '@type': 'type.googleapis.com/google.rpc.ErrorInfo', reason }] : [] } });

export const GOOGLE_BUSY_BODY = googleError(503, 'UNAVAILABLE');
export const GOOGLE_NO_FREE_QUOTA_BODY = googleError(429, 'RESOURCE_EXHAUSTED');

/** As Google answered a made up key of each shape. */
export const GOOGLE_REFUSED_KEYS = [
  [400, googleError(400, 'INVALID_ARGUMENT', 'API_KEY_INVALID')],
  [401, googleError(401, 'UNAUTHENTICATED', 'ACCESS_TOKEN_TYPE_UNSUPPORTED')],
] as const;

export const OPENAI_BUSY_BODY = JSON.stringify({ error: { message: 'internal detail', type: 'service_unavailable_error', code: 'server_is_overloaded' } });
export const ANTHROPIC_BUSY_BODY = JSON.stringify({ type: 'error', error: { type: 'overloaded_error', message: 'internal detail' } });
