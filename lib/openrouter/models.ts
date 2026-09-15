/**
 * BYOK only — visitors bringing their own OpenRouter key to pick a model of
 * their choice. Our own server-side free tier runs on Groq instead (see
 * lib/groq/models.ts): OpenRouter's $0-balance accounts are capped at 50
 * free-model requests/day account-wide, too little for public demo traffic.
 */
export const BYOK_MODEL_OPTIONS: { id: string; label: string }[] = [
  { id: "anthropic/claude-sonnet-4.5", label: "Claude Sonnet 4.5" },
  { id: "openai/gpt-4.1", label: "GPT-4.1" },
  { id: "google/gemini-2.5-pro", label: "Gemini 2.5 Pro" },
  { id: "deepseek/deepseek-chat", label: "DeepSeek Chat" },
];

export const DEFAULT_BYOK_MODEL = BYOK_MODEL_OPTIONS[0].id;

export const OPENROUTER_CHAT_COMPLETIONS_URL =
  "https://openrouter.ai/api/v1/chat/completions";
