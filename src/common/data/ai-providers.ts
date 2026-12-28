export const AI_PROVIDERS = [
  { id: 'google', name: 'Gemini', model: 'google:gemini-3.8-flash', keyPageUrl: 'https://aistudio.google.com/apikey', keyPattern: /AIza[\w-]{35}|AQ\.[\w.-]{20,}/ },
  { id: 'openai', name: 'OpenAI', model: 'openai:gpt-6.2-sol', keyPageUrl: 'https://platform.openai.com/api-keys', keyPattern: /sk-(?!ant-)[\w-]{20,}/ },
  { id: 'anthropic', name: 'Anthropic', model: 'anthropic:claude-opus-5-6', keyPageUrl: 'https://platform.claude.com/settings/keys', keyPattern: /sk-ant-[\w-]{20,}/ },
] as const;

export type AiProvider = (typeof AI_PROVIDERS)[number];

export const ANY_API_KEY = new RegExp(AI_PROVIDERS.map(({ keyPattern }) => keyPattern.source).join('|'), 'g');
export const API_KEY_NEEDED = 'api-key-needed';
export const API_KEY_LIMIT = 'Your AI provider says this key has no credit left or has reached its limit.';

export const providerOfKey = (apiKey: string) => AI_PROVIDERS.find(({ keyPattern }) => new RegExp(`^(?:${keyPattern.source})$`).test(apiKey));
export const containsApiKey = (text: string) => text.search(ANY_API_KEY) >= 0;
export const hideApiKeys = (text: string) => text.replace(ANY_API_KEY, '[hidden key]');
