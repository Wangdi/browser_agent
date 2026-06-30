import { describe, it, expect } from 'vitest';
import type {
  AgentState,
  Message,
  Conversation,
  ToolDefinition,
  ToolResult,
  LLMConfig,
  PageContext
} from '@/shared/types';

describe('types', () => {
  describe('AgentState', () => {
    it('accepts valid agent states', () => {
      const states: AgentState[] = ['idle', 'thinking', 'acting', 'confirming', 'error'];
      expect(states).toHaveLength(5);
    });
  });

  describe('Message', () => {
    it('creates a valid message object', () => {
      const message: Message = {
        id: 'msg-1',
        role: 'user',
        content: 'Hello',
        timestamp: Date.now()
      };
      expect(message.id).toBe('msg-1');
      expect(message.role).toBe('user');
      expect(message.content).toBe('Hello');
      expect(message.timestamp).toBeDefined();
    });

    it('accepts different roles', () => {
      const userMessage: Message = { id: '1', role: 'user', content: 'Hi', timestamp: 0 };
      const assistantMessage: Message = { id: '2', role: 'assistant', content: 'Hello', timestamp: 0 };
      const systemMessage: Message = { id: '3', role: 'system', content: 'System', timestamp: 0 };

      expect(userMessage.role).toBe('user');
      expect(assistantMessage.role).toBe('assistant');
      expect(systemMessage.role).toBe('system');
    });
  });

  describe('Conversation', () => {
    it('creates a valid conversation object', () => {
      const conversation: Conversation = {
        id: 'conv-1',
        title: 'Test Conversation',
        messages: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      expect(conversation.id).toBe('conv-1');
      expect(conversation.title).toBe('Test Conversation');
      expect(conversation.messages).toEqual([]);
    });
  });

  describe('ToolDefinition', () => {
    it('creates a valid tool definition', () => {
      const tool: ToolDefinition = {
        name: 'click',
        description: 'Click an element',
        parameters: { type: 'object', properties: { selector: { type: 'string' } } }
      };
      expect(tool.name).toBe('click');
      expect(tool.description).toBe('Click an element');
    });
  });

  describe('ToolResult', () => {
    it('creates a successful tool result', () => {
      const result: ToolResult = {
        success: true,
        data: { clicked: true }
      };
      expect(result.success).toBe(true);
      expect(result.data).toEqual({ clicked: true });
    });

    it('creates a failed tool result', () => {
      const result: ToolResult = {
        success: false,
        error: 'Element not found'
      };
      expect(result.success).toBe(false);
      expect(result.error).toBe('Element not found');
    });
  });

  describe('LLMConfig', () => {
    it('creates a valid LLM config', () => {
      const config: LLMConfig = {
        provider: 'openai',
        apiKey: 'sk-test',
        model: 'gpt-4'
      };
      expect(config.provider).toBe('openai');
      expect(config.apiKey).toBe('sk-test');
      expect(config.model).toBe('gpt-4');
    });

    it('accepts different providers', () => {
      const openai: LLMConfig = { provider: 'openai', apiKey: 'key', model: 'gpt-4' };
      const anthropic: LLMConfig = { provider: 'anthropic', apiKey: 'key', model: 'claude' };
      const google: LLMConfig = { provider: 'google', apiKey: 'key', model: 'gemini' };

      expect(openai.provider).toBe('openai');
      expect(anthropic.provider).toBe('anthropic');
      expect(google.provider).toBe('google');
    });
  });

  describe('PageContext', () => {
    it('creates a valid page context', () => {
      const context: PageContext = {
        url: 'https://example.com',
        title: 'Example',
        content: 'Page content'
      };
      expect(context.url).toBe('https://example.com');
      expect(context.title).toBe('Example');
      expect(context.content).toBe('Page content');
    });

    it('includes optional selection', () => {
      const context: PageContext = {
        url: 'https://example.com',
        title: 'Example',
        content: 'Page content',
        selection: 'selected text'
      };
      expect(context.selection).toBe('selected text');
    });
  });
});
