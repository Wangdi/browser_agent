import { describe, it, expect } from 'vitest';
import { LLMClient } from '@/background/api/llm-client';
import type { LLMConfig } from '@/shared/types';
import type { ToolDefinition } from '@/background/tools/types';

describe('LLMClient', () => {
  const mockConfig: LLMConfig = {
    provider: 'openai',
    apiKey: 'test-key',
    model: 'gpt-4o-mini',
  };

  it('creates client with config', () => {
    const client = new LLMClient(mockConfig);
    expect(client.getConfig().provider).toBe('openai');
  });

  it('builds system prompt with tools', () => {
    const client = new LLMClient(mockConfig);
    const tools: ToolDefinition[] = [
      { name: 'test', description: 'A test tool', parameters: { type: 'object' } },
    ];
    const systemPrompt = client.buildSystemPrompt(tools);
    expect(systemPrompt).toContain('test');
    expect(systemPrompt).toContain('A test tool');
  });

  it('formats messages for OpenAI', () => {
    const client = new LLMClient(mockConfig);
    const messages = [
      { id: '1', role: 'user' as const, content: 'Hello', timestamp: Date.now() },
    ];
    const formatted = client.formatMessages(messages);
    expect(formatted).toHaveLength(1);
    expect(formatted[0].role).toBe('user');
  });
});
