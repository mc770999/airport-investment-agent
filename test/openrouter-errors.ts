export const openRouterError = (metadata: Record<string, unknown>, code = 429) => JSON.stringify({ error: { message: 'Provider returned error', code, metadata } });

export const BUSY_MODEL_BODY = openRouterError({ provider_name: 'Decart', is_byok: false, provider_error_code: 'overloaded', limit_source: 'upstream_provider_shared_pool', retry_after_seconds: 5 });

export const DAILY_LIMIT_BODY = JSON.stringify({ error: { message: 'Rate limit exceeded: free-models-per-day.', code: 429, metadata: { headers: { 'X-RateLimit-Remaining': '0' }, provider_name: null } } });
