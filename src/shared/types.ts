// Agent states
export type AgentState = 'idle' | 'thinking' | 'acting' | 'confirming' | 'error';

// Message types for conversation
export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp: number;
  toolCalls?: ToolCallData[];
  toolCallId?: string; // Associates a tool result message with its tool call (OpenAI function calling)
}

export interface ToolCallData {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  result?: unknown;
}

// Conversation
export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

// Tool definition (OpenAI function format)
export interface ToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, {
      type: string;
      description?: string;
      enum?: string[];
      default?: unknown;
    }>;
    required?: string[];
  };
}

// Tool result
export interface ToolResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

// LLM config
export interface LLMConfig {
  provider: 'openai' | 'anthropic' | 'google' | 'custom';
  apiKey: string;
  model: string;
  endpoint?: string; // For custom providers (Ollama, LM Studio, etc.)
  maxTokens?: number;
  temperature?: number;
}

// Page context
export interface PageContext {
  url: string;
  title: string;
  content: string;
  selection?: string;
  metadata?: {
    description?: string;
    keywords?: string[];
    author?: string;
  };
}

// Settings
export interface Settings {
  llmConfig: LLMConfig;
  theme: 'light' | 'dark' | 'system';
  language: string;
  maxHistoryItems: number;
  autoSave: boolean;
  showNotifications: boolean;
}

// Conversation export format
export interface ConversationExport {
  version: string;
  exportedAt: number;
  conversation: Conversation;
}

// Error types
export interface AgentError {
  code: string;
  message: string;
  details?: unknown;
  recoverable: boolean;
}

export const ERROR_CODES = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  RATE_LIMIT: 'RATE_LIMIT',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  TOOL_NOT_FOUND: 'TOOL_NOT_FOUND',
  TOOL_EXECUTION_FAILED: 'TOOL_EXECUTION_FAILED',
  API_KEY_INVALID: 'API_KEY_INVALID',
  MODEL_NOT_FOUND: 'MODEL_NOT_FOUND',
  CONTEXT_TOO_LONG: 'CONTEXT_TOO_LONG',
} as const;