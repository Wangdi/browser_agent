import type { AgentState, Message } from '@/shared/types';
import { LLMClient } from '../api/llm-client';
import { globalToolRegistry } from '../tools/registry';
import { ToolExecutor } from './executor';
import type { AgentCallbacks, LoopResult, AgentAction } from './types';

export class AgentLoop {
  private state: AgentState = 'idle';
  private llmClient: LLMClient;
  private executor: ToolExecutor;
  private callbacks: AgentCallbacks = {};
  private messages: Message[] = [];
  private abortController: AbortController | null = null;

  constructor(llmConfig: { provider: 'openai' | 'anthropic' | 'google'; apiKey: string; model: string }) {
    this.llmClient = new LLMClient(llmConfig);
    this.executor = new ToolExecutor();
  }

  getState(): AgentState {
    return this.state;
  }

  getConversationId(): string | null {
    return this.currentConversationId;
  }

  private currentConversationId: string | null = null;

  onMessage(callback: (message: Message) => void): void {
    this.callbacks.onMessage = callback;
  }

  onStateChange(callback: (state: AgentState) => void): void {
    this.callbacks.onStateChange = callback;
  }

  onToolCall(callback: (toolName: string, params: Record<string, unknown>) => void): void {
    this.callbacks.onToolCall = callback;
  }

  private setState(newState: AgentState): void {
    this.state = newState;
    this.callbacks.onStateChange?.(newState);
  }

  async start(userInput: string, conversationId?: string): Promise<LoopResult> {
    this.currentConversationId = conversationId || this.generateConversationId();
    this.abortController = new AbortController();

    // Add user message
    const userMessage: Message = {
      id: this.generateId(),
      role: 'user',
      content: userInput,
      timestamp: Date.now(),
    };
    this.messages.push(userMessage);
    this.callbacks.onMessage?.(userMessage);

    // Process loop
    return this.processLoop();
  }

  stop(): void {
    this.abortController?.abort();
    this.setState('idle');
  }

  private async processLoop(): Promise<LoopResult> {
    this.setState('thinking');

    try {
      const tools = globalToolRegistry.listDefinitions();
      let response: string;

      // Stream response
      let assistantContent = '';
      const assistantMessage: Message = {
        id: this.generateId(),
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
      };

      this.callbacks.onMessage?.(assistantMessage);

      response = await this.llmClient.chat(this.messages, tools, (chunk) => {
        assistantContent += chunk;
        assistantMessage.content = assistantContent;
        this.callbacks.onMessage?.(assistantMessage);
      });

      assistantMessage.content = response;
      this.messages.push(assistantMessage);

      // Check for tool calls in response
      const toolCalls = this.parseToolCalls(response);
      if (toolCalls.length > 0) {
        this.setState('acting');

        for (const call of toolCalls) {
          this.callbacks.onToolCall?.(call.toolName!, call.toolParams!);

          const result = await this.executor.execute(call.toolName!, call.toolParams!);

          // Add tool result as system message
          const toolMessage: Message = {
            id: this.generateId(),
            role: 'system',
            content: JSON.stringify({ tool: call.toolName, result }),
            timestamp: Date.now(),
          };
          this.messages.push(toolMessage);
        }

        // Continue loop with tool results
        return this.processLoop();
      }

      this.setState('idle');

      return {
        success: true,
        messages: this.messages,
      };
    } catch (error) {
      this.setState('error');

      return {
        success: false,
        messages: this.messages,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private parseToolCalls(response: string): AgentAction[] {
    const calls: AgentAction[] = [];

    // Look for JSON tool calls in response
    const jsonRegex = /\{"tool":\s*"([^"]+)",\s*"params":\s*(\{[^}]+\})\}/g;
    let match;

    while ((match = jsonRegex.exec(response)) !== null) {
      try {
        const toolName = match[1];
        const params = JSON.parse(match[2]);
        calls.push({ type: 'tool_call', toolName, toolParams: params });
      } catch {
        // Invalid JSON, skip
      }
    }

    return calls;
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }

  private generateConversationId(): string {
    return `conv-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }
}
