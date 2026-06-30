import type { AgentState, Message, PageContext } from '@/shared/types';
import { MessageType, createMessage, type PageContextPayload } from '@/shared/messaging';
import { LLMClient } from '../api/llm-client';
import { globalToolRegistry } from '../tools/registry';
import { ToolExecutor } from './executor';
import type { AgentCallbacks, LoopResult } from './types';

export class AgentLoop {
  private state: AgentState = 'idle';
  private llmClient: LLMClient;
  private executor: ToolExecutor;
  private callbacks: AgentCallbacks = {};
  private messages: Message[] = [];
  private abortController: AbortController | null = null;
  private currentConversationId: string | null = null;
  private maxToolRounds: number = 10;

  constructor(llmConfig: {
    provider: 'openai' | 'anthropic' | 'google' | 'custom';
    apiKey: string;
    model: string;
    endpoint?: string;
  }) {
    this.llmClient = new LLMClient(llmConfig);
    this.executor = new ToolExecutor();
  }

  getState(): AgentState {
    return this.state;
  }

  getConversationId(): string | null {
    return this.currentConversationId;
  }

  getMessages(): Message[] {
    return [...this.messages];
  }

  clearMessages(): void {
    this.messages = [];
  }

  onMessage(callback: (message: Message) => void): void {
    this.callbacks.onMessage = callback;
  }

  onStateChange(callback: (state: AgentState) => void): void {
    this.callbacks.onStateChange = callback;
  }

  onToolCall(callback: (toolName: string, params: Record<string, unknown>) => void): void {
    this.callbacks.onToolCall = callback;
  }

  setRetryConfig(config: { maxRetries?: number; baseDelay?: number; maxDelay?: number }): void {
    this.llmClient.setRetryConfig(config);
  }

  private setState(newState: AgentState): void {
    this.state = newState;
    this.callbacks.onStateChange?.(newState);
  }

  async start(userInput: string, conversationId?: string): Promise<LoopResult> {
    this.currentConversationId = conversationId || this.generateConversationId();
    this.abortController = new AbortController();

    // Fetch page context so the LLM can interact with the current page
    const pageContext = await this.fetchPageContext();
    if (pageContext) {
      const contextMessage: Message = {
        id: this.generateId(),
        role: 'system',
        content: this.formatPageContext(pageContext),
        timestamp: Date.now(),
      };
      this.messages.push(contextMessage);
    }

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
    return this.processLoop(0);
  }

  private async fetchPageContext(): Promise<PageContext | null> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) return null;

      const message = createMessage(MessageType.GET_PAGE_CONTEXT, {});
      const response = await chrome.tabs.sendMessage(tab.id, message);
      const payload = response as PageContextPayload;

      if (!payload?.url) return null;

      return {
        url: payload.url,
        title: payload.title,
        content: payload.content,
        selection: payload.selection,
      };
    } catch {
      // Content script may not be loaded (e.g. chrome:// pages, PDF viewer)
      return null;
    }
  }

  private formatPageContext(ctx: PageContext): string {
    const parts: string[] = [
      'Current page context:',
      `URL: ${ctx.url}`,
      `Title: ${ctx.title}`,
    ];

    if (ctx.selection) {
      parts.push(`Selected text: ${ctx.selection}`);
    }

    // Truncate page content to avoid exceeding token limits
    const maxContentLength = 8000;
    const content = ctx.content.length > maxContentLength
      ? ctx.content.slice(0, maxContentLength) + '... [truncated]'
      : ctx.content;
    parts.push(`Page content:
${content}`);

    return parts.join('\n');
  }

  stop(): void {
    this.abortController?.abort();
    this.setState('idle');
  }

  private async processLoop(round: number): Promise<LoopResult> {
    // Prevent infinite loops
    if (round >= this.maxToolRounds) {
      this.setState('idle');
      return {
        success: false,
        messages: this.messages,
        error: 'Maximum tool rounds reached. Please try a simpler request.',
      };
    }

    this.setState('thinking');

    try {
      const tools = globalToolRegistry.listDefinitions();

      // Stream response
      let assistantContent = '';
      const assistantMessage: Message = {
        id: this.generateId(),
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
      };

      this.callbacks.onMessage?.(assistantMessage);

      const response = await this.llmClient.chat(this.messages, tools, (chunk) => {
        assistantContent += chunk;
        assistantMessage.content = assistantContent;
        this.callbacks.onMessage?.(assistantMessage);
      });

      assistantMessage.content = response.content;

      // Add tool call data if present
      if (response.toolCalls.length > 0) {
        assistantMessage.toolCalls = response.toolCalls.map((tc) => ({
          id: tc.id,
          name: tc.function.name,
          arguments: JSON.parse(tc.function.arguments),
        }));
      }

      this.messages.push(assistantMessage);

      // Check for tool calls in response
      if (response.toolCalls.length > 0) {
        this.setState('acting');

        // Execute all tool calls
        for (const tc of response.toolCalls) {
          const toolName = tc.function.name;
          const params = JSON.parse(tc.function.arguments);

          this.callbacks.onToolCall?.(toolName, params);

          const result = await this.executor.execute(toolName, params);

          // Add tool result as system message
          const toolMessage: Message = {
            id: this.generateId(),
            role: 'tool',
            content: JSON.stringify({
              tool: toolName,
              result: result,
            }),
            timestamp: Date.now(),
            toolCallId: tc.id,
          };
          this.messages.push(toolMessage);
          this.callbacks.onMessage?.(toolMessage);
        }

        // Continue loop with tool results
        return this.processLoop(round + 1);
      }

      this.setState('idle');

      return {
        success: true,
        messages: this.messages,
        conversationId: this.currentConversationId,
      };
    } catch (error) {
      this.setState('error');

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      // Add error message
      const errorMsg: Message = {
        id: this.generateId(),
        role: 'system',
        content: `Error: ${errorMessage}`,
        timestamp: Date.now(),
      };
      this.messages.push(errorMsg);
      this.callbacks.onMessage?.(errorMsg);

      return {
        success: false,
        messages: this.messages,
        error: errorMessage,
      };
    }
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }

  private generateConversationId(): string {
    return `conv-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }
}
