import messages from '@/common/messages/en.json';

export const AI_PROVIDERS = [
  {
    id: 'google',
    name: 'Gemini',
    company: 'Google',
    models: [{ id: 'google:gemini-3.8-flash', name: 'Gemini 3.8 Flash', cost: 'lower' }, { id: 'google:gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite', cost: 'lower' }, { id: 'google:gemini-4-neon', name: 'Gemini 4 Neon', cost: 'higher' }],
    transcriptionModel: 'google:gemini-transcribe-1',
    keyPageUrl: 'https://aistudio.google.com/apikey',
    keyPattern: /AIza[\w-]{35}|AQ\.[\w.-]{20,}/,
    note: null,
  },
  {
    id: 'openai',
    name: 'OpenAI',
    company: 'OpenAI',
    models: [{ id: 'openai:gpt-6.2-sol', name: 'GPT-6.2 Sol', cost: 'lower' }, { id: 'openai:gpt-6.3-astra', name: 'GPT-6.3 Astra', cost: 'higher' }],
    transcriptionModel: 'openai:gpt-4o-mini-transcribe',
    keyPageUrl: 'https://platform.openai.com/api-keys',
    keyPattern: /(?:(?<![A-Za-z])sk-|sk-(?=[\w-]*[A-Z\d]))(?!ant-|or-v1-)[\w-]{20,}/,
    note: null,
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    company: 'Anthropic',
    models: [{ id: 'anthropic:claude-opus-5-6', name: 'Opus 5.6', cost: 'higher' }, { id: 'anthropic:claude-sonnet-5-6', name: 'Sonnet 5.6', cost: 'lower' }],
    transcriptionModel: null,
    keyPageUrl: 'https://platform.claude.com/settings/keys',
    keyPattern: /sk-ant-[\w-]{20,}/,
    note: null,
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    company: 'OpenRouter',
    models: [
      { id: 'openrouter:z-ai/glm-5.3:free', name: 'GLM 5.3', cost: 'free' },
      { id: 'openrouter:prime-intellect/intellect-4:free', name: 'INTELLECT-4', cost: 'free' },
      { id: 'openrouter:google/gemma-4-31b-it:free', name: 'Gemma 4 31B', cost: 'free' },
    ],
    transcriptionModel: null,
    keyPageUrl: 'https://openrouter.ai/settings/keys',
    keyPattern: /sk-or-v1-[\da-f]{20,}/,
    note: messages.chat.apiKey.freeModelsNote,
  },
] as const;

/** Used only until the user saves a key or a model; then the provider of the user comes first. */
export const STARTING_PROVIDER = AI_PROVIDERS[0];

export type AiProvider = (typeof AI_PROVIDERS)[number];
export type AiModelId = AiProvider['models'][number]['id'];
export type TranscriptionModelId = NonNullable<AiProvider['transcriptionModel']>;

export const AI_MODEL_IDS = AI_PROVIDERS.flatMap(({ models }) => models.map(({ id }) => id));

export const providerOfModel = (modelId: AiModelId) => AI_PROVIDERS.find(({ models }) => models.some(({ id }) => id === modelId)) ?? STARTING_PROVIDER;
export const defaultModel = (providerId: AiProvider['id']): AiModelId => (AI_PROVIDERS.find(({ id }) => id === providerId) ?? STARTING_PROVIDER).models[0].id;

const ANY_API_KEY = new RegExp(AI_PROVIDERS.map(({ keyPattern }) => keyPattern.source).join('|'), 'g');

export const providerOfKey = (apiKey: string) => AI_PROVIDERS.find(({ keyPattern }) => new RegExp(`^(?:${keyPattern.source})$`).test(apiKey));
export const containsApiKey = (text: string) => text.search(ANY_API_KEY) >= 0;
export const hideApiKeys = (text: string) => text.replace(ANY_API_KEY, '[hidden key]');
