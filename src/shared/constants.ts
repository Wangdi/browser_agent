// Extension storage keys
export const STORAGE_KEYS = {
  LLM_CONFIG: 'llmConfig',
  UI_CONFIG: 'uiConfig',
  CONVERSATIONS: 'conversations',
  CURRENT_CONVERSATION: 'currentConversation',
} as const;

// Default values
export const DEFAULTS = {
  LLM_MODEL: 'gpt-4o-mini',
  MAX_TOKENS: 4096,
  TEMPERATURE: 0.7,
} as const;

// UI constants
export const UI = {
  ORB_SIZE: 48,
  MINI_PANEL_WIDTH: 320,
  FULL_PANEL_WIDTH: 400,
  FULL_PANEL_HEIGHT: 600,
} as const;
