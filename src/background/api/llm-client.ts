import type { LLMConfig, Message } from '@/shared/types';
import type { ToolDefinition } from '../tools/types';

interface ChatCompletionMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatCompletionRequest {
  model: string;
  messages: ChatCompletionMessage[];
  tools?: ToolDefinition[];
  stream?: boolean;
}

export class LLMClient {
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = config;
  }

  getConfig(): LLMConfig {
    return { ...this.config };
  }

  updateConfig(config: Partial<LLMConfig>): void {
    this.config = { ...this.config, ...config };
  }

  buildSystemPrompt(tools: ToolDefinition[]): string {
    const toolDescriptions = tools
      .map((t) => `- ${t.name}: ${t.description}`)
      .join('\n');

    return `You are a helpful browser assistant. You can help users interact with web pages and process content.

Available tools:
${toolDescriptions}

When you need to use a tool, respond with a JSON object in this format:
{"tool": "tool_name", "params": {...}}

Otherwise, respond normally to help the user.`;
  }

  formatMessages(messages: Message[]): ChatCompletionMessage[] {
    return messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));
  }

  async chat(
    messages: Message[],
    tools: ToolDefinition[],
    onStream?: (chunk: string) => void
  ): Promise<string> {
    const systemPrompt = this.buildSystemPrompt(tools);
    const formattedMessages = [
      { role: 'system' as const, content: systemPrompt },
      ...this.formatMessages(messages),
    ];

    const request: ChatCompletionRequest = {
      model: this.config.model,
      messages: formattedMessages,
      tools: tools.length > 0 ? tools : undefined,
      stream: !!onStream,
    };

    const response = await this.makeRequest(request, onStream);
    return response;
  }

  private async makeRequest(
    request: ChatCompletionRequest,
    onStream?: (chunk: string) => void
  ): Promise<string> {
    const endpoint = this.getEndpoint();
    const headers = this.getHeaders();

    if (onStream) {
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
  ): Promise<string> {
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
            const content = this.extractStreamContent(parsed);
            if (content) {
              fullContent += content;
              onStream(content);
            }
          } catch {
            // Skip invalid JSON
          }
        }
      }
    }

    return fullContent;
  }

  private getEndpoint(): string {
    switch (this.config.provider) {
      case 'openai':
        return 'https://api.openai.com/v1/chat/completions';
      case 'anthropic':
        return 'https://api.anthropic.com/v1/messages';
      case 'google':
        return `https://generativelanguage.googleapis.com/v1/models/${this.config.model}:generateContent`;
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
    }

    return headers;
  }

  private extractContent(data: Record<string, unknown>): string {
    // OpenAI format
    if (data.choices && Array.isArray(data.choices)) {
      return (data.choices[0] as { message: { content: string } }).message.content;
    }
    // Anthropic format
    if (data.content && Array.isArray(data.content)) {
      return (data.content[0] as { text: string }).text;
    }
    // Google format
    if (data.candidates && Array.isArray(data.candidates)) {
      const parts = (data.candidates[0] as { content: { parts: Array<{ text: string }> } }).content.parts;
      return parts.map((p: { text: string }) => p.text).join('');
    }
    return '';
  }

  private extractStreamContent(data: Record<string, unknown>): string {
    // OpenAI stream format
    if (data.choices && Array.isArray(data.choices)) {
      const delta = (data.choices[0] as { delta?: { content?: string } }).delta;
      return delta?.content || '';
    }
    return '';
  }
}
