import type { Message, AgentState } from '@/shared/types';
import type { ToolResult } from '../tools/types';

export interface AgentContext {
  conversationId: string;
  messages: Message[];
  currentPageUrl?: string;
  currentPageContent?: string;
}

export interface AgentAction {
  type: 'tool_call' | 'response' | 'confirm';
  toolName?: string;
  toolParams?: Record<string, unknown>;
  content?: string;
}

export interface AgentCallbacks {
  onMessage?: (message: Message) => void;
  onStateChange?: (state: AgentState) => void;
  onToolCall?: (toolName: string, params: Record<string, unknown>) => void;
  onConfirm?: (message: string, actions: AgentAction[]) => Promise<boolean>;
}

export interface LoopResult {
  success: boolean;
  messages: Message[];
  toolResults?: ToolResult[];
  error?: string;
  conversationId?: string | null;
}
