// Agent states
export type AgentState = 'idle' | 'thinking' | 'acting' | 'confirming' | 'error';

// Message types for conversation
export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

// Conversation
export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

// Tool definition
export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

// Tool result
export interface ToolResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

// LLM config
export interface LLMConfig {
  provider: 'openai' | 'anthropic' | 'google';
  apiKey: string;
  model: string;
}

// Page context
export interface PageContext {
  url: string;
  title: string;
  content: string;
  selection?: string;
}
