import type { LLMConfig, Message } from '@/shared/types';
import type { ToolDefinition } from '../tools/types';

interface ChatCompletionMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  name?: string;
  tool_call_id?: string;
  tool_calls?: ToolCall[];
}

interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

interface ChatCompletionRequest {
  model: string;
  messages: ChatCompletionMessage[];
  tools?: Array<{
    type: 'function';
    function: {
      name: string;
      description: string;
      parameters: Record<string, unknown>;
    };
  }>;
  stream?: boolean;
  max_tokens?: number;
  temperature?: number;
}

interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 10000,
};

export class LLMClient {
  private config: LLMConfig;
  private retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG;

  constructor(config: LLMConfig) {
    this.config = config;
  }

  getConfig(): LLMConfig {
    return { ...this.config };
  }

  updateConfig(config: Partial<LLMConfig>): void {
    this.config = { ...this.config, ...config };
  }

  setRetryConfig(config: Partial<RetryConfig>): void {
    this.retryConfig = { ...this.retryConfig, ...config };
  }

  buildSystemPrompt(tools: ToolDefinition[]): string {
    const toolDescriptions = tools
      .map((t) => `- ${t.name}: ${t.description}`)
      .join('\n');

    return `You are a helpful browser assistant. You can help users interact with web pages and process content.

Available tools:
${toolDescriptions}

Use the provided tools when appropriate to help the user. Always respond helpfully and accurately.`;
  }

  formatMessages(messages: Message[]): ChatCompletionMessage[] {
    return messages.map((m) => {
      // Tool result messages carry tool_call_id for OpenAI function calling
      if (m.role === 'tool') {
        try {
          const parsed = JSON.parse(m.content);
          return {
            role: 'tool' as const,
            content: JSON.stringify(parsed.result),
            name: parsed.tool,
            tool_call_id: m.toolCallId,
          };
        } catch {
          return { role: 'tool' as const, content: m.content, tool_call_id: m.toolCallId };
        }
      }

      // Assistant messages with native tool calls need tool_calls in the payload
      if (m.role === 'assistant' && m.toolCalls && m.toolCalls.length > 0) {
        return {
          role: 'assistant' as const,
          content: m.content || '',
          tool_calls: m.toolCalls.map((tc) => ({
            id: tc.id,
            type: 'function' as const,
            function: {
              name: tc.name,
              arguments: JSON.stringify(tc.arguments),
            },
          })),
        };
      }

      return { role: m.role, content: m.content };
    });
  }

  formatToolsForOpenAI(tools: ToolDefinition[]): Array<{
    type: 'function';
    function: {
      name: string;
      description: string;
      parameters: Record<string, unknown>;
    };
  }> {
    return tools.map((tool) => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters as Record<string, unknown>,
      },
    }));
  }

  async chat(
    messages: Message[],
    tools: ToolDefinition[],
    onStream?: (chunk: string) => void
  ): Promise<{ content: string; toolCalls: ToolCall[] }> {
    const systemPrompt = this.buildSystemPrompt(tools);
    const formattedMessages = [
      { role: 'system' as const, content: systemPrompt },
      ...this.formatMessages(messages),
    ];

    const request: ChatCompletionRequest = {
      model: this.config.model,
      messages: formattedMessages,
      max_tokens: 4096,
      temperature: 0.7,
    };

    // Use native function calling for OpenAI-compatible APIs
    if (this.config.provider === 'openai' || this.config.provider === 'custom') {
      request.tools = tools.length > 0 ? this.formatToolsForOpenAI(tools) : undefined;
    }

    if (onStream) {
      request.stream = true;
    }

    return this.makeRequestWithRetry(request, onStream);
  }

  private async makeRequestWithRetry(
    request: ChatCompletionRequest,
    onStream?: (chunk: string) => void,
    attempt: number = 0
  ): Promise<{ content: string; toolCalls: ToolCall[] }> {
    try {
      return await this.makeRequest(request, onStream);
    } catch (error) {
      const isRetryable = this.isRetryableError(error);
      const shouldRetry = attempt < this.retryConfig.maxRetries && isRetryable;

      if (shouldRetry) {
        const delay = this.calculateDelay(attempt);
        await this.sleep(delay);
        return this.makeRequestWithRetry(request, onStream, attempt + 1);
      }

      throw error;
    }
  }

  private isRetryableError(error: unknown): boolean {
    if (error instanceof Error) {
      const message = error.message.toLowerCase();
      // Retry on rate limits, server errors, and network issues
      return (
        message.includes('429') ||
        message.includes('500') ||
        message.includes('502') ||
        message.includes('503') ||
        message.includes('504') ||
        message.includes('network') ||
        message.includes('timeout')
      );
    }
    return false;
  }

  private calculateDelay(attempt: number): number {
    // Exponential backoff with jitter
    const delay = Math.min(
      this.retryConfig.baseDelay * Math.pow(2, attempt),
      this.retryConfig.maxDelay
    );
    const jitter = Math.random() * 0.1 * delay;
    return Math.floor(delay + jitter);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async makeRequest(
    request: ChatCompletionRequest,
    onStream?: (chunk: string) => void
  ): Promise<{ content: string; toolCalls: ToolCall[] }> {
    const endpoint = this.getEndpoint();
    const headers = this.getHeaders();

    if (onStream && request.stream) {
      return this.streamRequest(endpoint, headers, request, onStream);
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`LLM API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    return this.extractContent(data);
  }

  private async streamRequest(
    endpoint: string,
    headers: Record<string, string>,
    request: ChatCompletionRequest,
    onStream: (chunk: string) => void
  ): Promise<{ content: string; toolCalls: ToolCall[] }> {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...request, stream: true }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`LLM API error: ${response.status} - ${error}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body');
    }

    const decoder = new TextDecoder();
    let fullContent = '';
    const toolCalls: ToolCall[] = [];
    let currentToolCall: Partial<ToolCall> | null = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n').filter((line) => line.trim() !== '');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            const result = this.extractStreamContent(parsed, currentToolCall);

            if (result.content) {
              fullContent += result.content;
              onStream(result.content);
            }

            // Handle completed tool call before setting new one,
            // since a new tool call may start in the same chunk
            if (result.completedToolCall) {
              toolCalls.push(result.completedToolCall);
            }

            if (result.toolCall) {
              currentToolCall = result.toolCall;
            } else if (result.completedToolCall) {
              currentToolCall = null;
            }
          } catch {
            // Skip invalid JSON
          }
        }
      }
    }

    return { content: fullContent, toolCalls };
  }

  private getEndpoint(): string {
    // Custom endpoint takes precedence
    if (this.config.provider === 'custom' && this.config.endpoint) {
      return this.config.endpoint;
    }

    switch (this.config.provider) {
      case 'openai':
        return 'https://api.openai.com/v1/chat/completions';
      case 'anthropic':
        return 'https://api.anthropic.com/v1/messages';
      case 'google':
        return `https://generativelanguage.googleapis.com/v1/models/${this.config.model}:generateContent`;
      case 'custom':
        return this.config.endpoint || 'http://localhost:11434/v1/chat/completions';
      default:
        throw new Error(`Unknown provider: ${this.config.provider}`);
    }
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    switch (this.config.provider) {
      case 'openai':
        headers['Authorization'] = `Bearer ${this.config.apiKey}`;
        break;
      case 'anthropic':
        headers['x-api-key'] = this.config.apiKey;
        headers['anthropic-version'] = '2023-06-01';
        break;
      case 'google':
        headers['x-goog-api-key'] = this.config.apiKey;
        break;
      case 'custom':
        if (this.config.apiKey) {
          headers['Authorization'] = `Bearer ${this.config.apiKey}`;
        }
        break;
    }

    return headers;
  }

  private extractContent(data: Record<string, unknown>): { content: string; toolCalls: ToolCall[] } {
    const toolCalls: ToolCall[] = [];

    // OpenAI format
    if (data.choices && Array.isArray(data.choices)) {
      const choice = data.choices[0] as {
        message: {
          content?: string;
          tool_calls?: Array<{
            id: string;
            type: 'function';
            function: { name: string; arguments: string };
          }>;
        };
      };

      if (choice.message.tool_calls) {
        for (const tc of choice.message.tool_calls) {
          toolCalls.push({
            id: tc.id,
            type: tc.type,
            function: tc.function,
          });
        }
      }

      return { content: choice.message.content || '', toolCalls };
    }

    // Anthropic format
    if (data.content && Array.isArray(data.content)) {
      return { content: (data.content[0] as { text: string }).text, toolCalls };
    }

    // Google format
    if (data.candidates && Array.isArray(data.candidates)) {
      const parts = (data.candidates[0] as { content: { parts: Array<{ text: string }> } }).content
        .parts;
      return { content: parts.map((p: { text: string }) => p.text).join(''), toolCalls };
    }

    return { content: '', toolCalls };
  }

  private extractStreamContent(
    data: Record<string, unknown>,
    currentToolCall: Partial<ToolCall> | null
  ): {
    content: string;
    toolCall: Partial<ToolCall> | null;
    completedToolCall: ToolCall | null;
  } {
    // OpenAI stream format
    if (data.choices && Array.isArray(data.choices)) {
      const choice = data.choices[0] as {
        delta?: {
          content?: string;
          tool_calls?: Array<{
            id?: string;
            type?: 'function';
            function?: { name?: string; arguments?: string };
          }>;
        };
        finish_reason?: string;
      };

      // Handle tool calls in stream
      if (choice.delta?.tool_calls) {
        for (const tc of choice.delta.tool_calls) {
          if (tc.id) {
            // New tool call — if one is already in progress, complete it first
            if (currentToolCall && currentToolCall.id !== tc.id) {
              return {
                content: '',
                toolCall: {
                  id: tc.id,
                  type: tc.type || 'function',
                  function: { name: tc.function?.name || '', arguments: tc.function?.arguments || '' },
                },
                completedToolCall: currentToolCall as ToolCall,
              };
            }
            currentToolCall = {
              id: tc.id,
              type: tc.type || 'function',
              function: { name: tc.function?.name || '', arguments: tc.function?.arguments || '' },
            };
          } else if (currentToolCall && tc.function?.arguments) {
            // Append to existing tool call
            currentToolCall.function!.arguments += tc.function.arguments;
          }
        }
      }

      // Check if tool call is complete (finish_reason may arrive in a separate chunk)
      if (choice.finish_reason === 'tool_calls' && currentToolCall) {
        return {
          content: '',
          toolCall: null,
          completedToolCall: currentToolCall as ToolCall,
        };
      }

      if (choice.delta?.tool_calls) {
        return { content: '', toolCall: currentToolCall, completedToolCall: null };
      }

      return {
        content: choice.delta?.content || '',
        toolCall: currentToolCall,
        completedToolCall: null,
      };
    }

    return { content: '', toolCall: null, completedToolCall: null };
  }
}
