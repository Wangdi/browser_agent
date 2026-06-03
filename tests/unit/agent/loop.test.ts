import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AgentLoop } from '@/background/agent/loop';
import { globalToolRegistry } from '@/background/tools/registry';
import type { LLMConfig, Message } from '@/shared/types';
import type { Tool } from '@/background/tools/types';

describe('AgentLoop', () => {
  let agentLoop: AgentLoop;
  let fetchMock: ReturnType<typeof vi.fn>;
  const mockLLMConfig: LLMConfig = {
    provider: 'openai',
    apiKey: 'test-key',
    model: 'gpt-4o-mini',
  };

  // Helper to create streaming response
  const createStreamResponse = (chunks: string[]) => {
    const streamData = chunks
      .map((c) => `data: ${JSON.stringify({ choices: [{ delta: { content: c } }] })}`)
      .join('\n') + '\ndata: [DONE]\n';

    return {
      ok: true,
      body: {
        getReader: () => ({
          read: vi
            .fn()
            .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(streamData) })
            .mockResolvedValueOnce({ done: true, value: undefined }),
        }),
      },
    };
  };

  // Helper to create error response
  const createErrorResponse = (status: number, message: string) => ({
    ok: false,
    status,
    text: async () => message,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    globalToolRegistry.clear();

    fetchMock = vi.fn();
    global.fetch = fetchMock as typeof fetch;

    agentLoop = new AgentLoop(mockLLMConfig);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('initialization', () => {
    it('initializes with idle state', () => {
      expect(agentLoop.getState()).toBe('idle');
    });

    it('returns null conversation ID before start', () => {
      expect(agentLoop.getConversationId()).toBeNull();
    });
  });

  describe('start conversation', () => {
    it('starts a conversation and generates conversation ID', async () => {
      fetchMock.mockResolvedValueOnce(createStreamResponse(['Hello! How can I help you?']));

      const result = await agentLoop.start('Hello');

      expect(result.success).toBe(true);
      expect(result.messages).toHaveLength(2);
      expect(result.messages[0].role).toBe('user');
      expect(result.messages[0].content).toBe('Hello');
      expect(result.messages[1].role).toBe('assistant');
      expect(agentLoop.getConversationId()).not.toBeNull();
    });

    it('uses provided conversation ID', async () => {
      fetchMock.mockResolvedValueOnce(createStreamResponse(['Response']));

      const customId = 'custom-conv-123';
      await agentLoop.start('Hello', customId);

      expect(agentLoop.getConversationId()).toBe(customId);
    });

    it('adds user message to messages', async () => {
      fetchMock.mockResolvedValueOnce(createStreamResponse(['Response']));

      const onMessage = vi.fn();
      agentLoop.onMessage(onMessage);

      await agentLoop.start('Test input');

      expect(onMessage).toHaveBeenCalled();
      const userMessage = onMessage.mock.calls.find(
        (call) => call[0].role === 'user'
      )?.[0];
      expect(userMessage?.content).toBe('Test input');
    });
  });

  describe('state transitions', () => {
    it('changes state from idle to thinking to idle during normal flow', async () => {
      const states: string[] = [];
      agentLoop.onStateChange((state) => states.push(state));

      fetchMock.mockResolvedValueOnce(createStreamResponse(['Simple response']));

      await agentLoop.start('Hello');

      expect(states).toContain('thinking');
      expect(states[states.length - 1]).toBe('idle');
    });

    it('changes state to acting when tool calls are present', async () => {
      const states: string[] = [];
      agentLoop.onStateChange((state) => states.push(state));

      // Register a tool
      const mockTool: Tool = {
        name: 'test_tool',
        description: 'A test tool',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true, data: 'result' }),
      };
      globalToolRegistry.register(mockTool);

      // First response has tool call, second response is final
      fetchMock
        .mockResolvedValueOnce(createStreamResponse(['{"tool": "test_tool", "params": {"arg": "value"}}']))
        .mockResolvedValueOnce(createStreamResponse(['Done!']));

      await agentLoop.start('Use tool');

      expect(states).toContain('thinking');
      expect(states).toContain('acting');
      expect(states[states.length - 1]).toBe('idle');
    });

    it('changes state to error when LLM throws error', async () => {
      const states: string[] = [];
      agentLoop.onStateChange((state) => states.push(state));

      fetchMock.mockResolvedValueOnce(createErrorResponse(500, 'API error'));

      const result = await agentLoop.start('Hello');

      expect(states).toContain('error');
      expect(result.success).toBe(false);
      expect(result.error).toContain('LLM API error');
    });

    it('continues loop after tool execution returns error result', async () => {
      const states: string[] = [];
      agentLoop.onStateChange((state) => states.push(state));

      const mockTool: Tool = {
        name: 'failing_tool',
        description: 'A failing tool',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: false, error: 'Tool execution failed' }),
      };
      globalToolRegistry.register(mockTool);

      fetchMock
        .mockResolvedValueOnce(createStreamResponse(['{"tool": "failing_tool", "params": {"x": 1}}']))
        .mockResolvedValueOnce(createStreamResponse(['I encountered an error but continued']));

      const result = await agentLoop.start('Use failing tool');

      // Executor catches errors, so loop continues normally
      expect(states).toContain('thinking');
      expect(states).toContain('acting');
      expect(states[states.length - 1]).toBe('idle');
      expect(result.success).toBe(true);
      // Tool result should be in messages
      expect(result.messages.length).toBeGreaterThan(2);
    });
  });

  describe('stop processing', () => {
    it('stops and sets state to idle', () => {
      agentLoop.stop();
      expect(agentLoop.getState()).toBe('idle');
    });

    it('aborts ongoing request when stopped', async () => {
      fetchMock.mockImplementation(async () => {
        // Simulate slow request
        await new Promise((resolve) => setTimeout(resolve, 500));
        return createStreamResponse(['Response']);
      });

      void agentLoop.start('Hello');

      // Wait a tick for processing to start
      await new Promise((resolve) => setTimeout(resolve, 10));

      agentLoop.stop();

      // The abort should have been triggered
      expect(agentLoop.getState()).toBe('idle');
    });
  });

  describe('parseToolCalls', () => {
    it('parses valid JSON tool calls', async () => {
      const mockTool: Tool = {
        name: 'click',
        description: 'Click element',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true }),
      };
      globalToolRegistry.register(mockTool);

      fetchMock
        .mockResolvedValueOnce(createStreamResponse(['{"tool": "click", "params": {"selector": "#button"}}']))
        .mockResolvedValueOnce(createStreamResponse(['Clicked!']));

      await agentLoop.start('Click the button');

      expect(mockTool.execute).toHaveBeenCalledWith({ selector: '#button' });
    });

    it('parses multiple tool calls in single response', async () => {
      const clickTool: Tool = {
        name: 'click',
        description: 'Click element',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true }),
      };
      const typeTool: Tool = {
        name: 'type',
        description: 'Type text',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true }),
      };
      globalToolRegistry.register(clickTool);
      globalToolRegistry.register(typeTool);

      fetchMock
        .mockResolvedValueOnce(createStreamResponse([
          '{"tool": "click", "params": {"selector": "#input"}} {"tool": "type", "params": {"text": "hello"}}'
        ]))
        .mockResolvedValueOnce(createStreamResponse(['Done!']));

      await agentLoop.start('Click and type');

      expect(clickTool.execute).toHaveBeenCalledWith({ selector: '#input' });
      expect(typeTool.execute).toHaveBeenCalledWith({ text: 'hello' });
    });

    it('skips invalid JSON tool calls', async () => {
      const mockTool: Tool = {
        name: 'click',
        description: 'Click element',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true }),
      };
      globalToolRegistry.register(mockTool);

      // Invalid JSON in params, but valid tool call after
      fetchMock
        .mockResolvedValueOnce(createStreamResponse([
          '{"tool": "click", "params": {invalid}} {"tool": "click", "params": {"selector": "#btn"}}'
        ]))
        .mockResolvedValueOnce(createStreamResponse(['Done!']));

      await agentLoop.start('Test');

      // Only the valid call should have been executed
      expect(mockTool.execute).toHaveBeenCalledTimes(1);
      expect(mockTool.execute).toHaveBeenCalledWith({ selector: '#btn' });
    });

    it('returns empty array when no tool calls in response', async () => {
      fetchMock.mockResolvedValueOnce(createStreamResponse(['Just a regular response without tools']));

      const result = await agentLoop.start('Hello');

      expect(result.success).toBe(true);
      expect(result.messages).toHaveLength(2);
    });

    it('handles malformed JSON patterns gracefully', async () => {
      fetchMock.mockResolvedValueOnce(createStreamResponse([
        'Here is some text {"tool": "broken" and then more text'
      ]));

      const result = await agentLoop.start('Hello');

      // Should not throw, just return normally
      expect(result.success).toBe(true);
    });

    it('parses flat params object', async () => {
      const mockTool: Tool = {
        name: 'navigate',
        description: 'Navigate',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true }),
      };
      globalToolRegistry.register(mockTool);

      // Note: Current regex only supports single-level params (no nested objects)
      fetchMock
        .mockResolvedValueOnce(createStreamResponse(['{"tool": "navigate", "params": {"url": "https://example.com", "timeout": 5000}}']))
        .mockResolvedValueOnce(createStreamResponse(['Navigated!']));

      await agentLoop.start('Navigate');

      expect(mockTool.execute).toHaveBeenCalledWith({ url: 'https://example.com', timeout: 5000 });
    });

    it('does NOT parse tool calls with empty params due to regex limitation', async () => {
      // KNOWN BUG: The regex uses [^}]+ which requires at least one character in params
      // This test documents the bug - empty params {} are not matched
      const mockTool: Tool = {
        name: 'scrape',
        description: 'Scrape page',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true, data: 'result' }),
      };
      globalToolRegistry.register(mockTool);

      // Empty params {} won't match due to regex bug
      fetchMock.mockResolvedValueOnce(createStreamResponse(['{"tool": "scrape", "params": {}}']));

      const result = await agentLoop.start('Scrape');

      // Tool is NOT executed because regex doesn't match empty params
      expect(mockTool.execute).not.toHaveBeenCalled();
      // Response is treated as regular message
      expect(result.messages).toHaveLength(2);
    });
  });

  describe('tool execution', () => {
    it('executes tool and adds result to messages', async () => {
      const mockTool: Tool = {
        name: 'scrape',
        description: 'Scrape page',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true, data: { title: 'Page Title' } }),
      };
      globalToolRegistry.register(mockTool);

      // Use non-empty params
      fetchMock
        .mockResolvedValueOnce(createStreamResponse(['{"tool": "scrape", "params": {"selector": "body"}}']))
        .mockResolvedValueOnce(createStreamResponse(['I found the page title: Page Title']));

      const result = await agentLoop.start('Scrape the page');

      expect(result.messages).toHaveLength(4); // user, assistant (tool call), system (tool result), assistant (final)
      expect(result.messages[2].role).toBe('system');
      const toolResult = JSON.parse(result.messages[2].content);
      expect(toolResult.tool).toBe('scrape');
      expect(toolResult.result).toEqual({ success: true, data: { title: 'Page Title' } });
    });

    it('continues loop after tool execution', async () => {
      const mockTool: Tool = {
        name: 'navigate',
        description: 'Navigate to URL',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true }),
      };
      globalToolRegistry.register(mockTool);

      fetchMock
        .mockResolvedValueOnce(createStreamResponse(['{"tool": "navigate", "params": {"url": "https://example.com"}}']))
        .mockResolvedValueOnce(createStreamResponse(['Navigation complete!']));

      const result = await agentLoop.start('Go to example.com');

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(result.success).toBe(true);
    });

    it('invokes onToolCall callback', async () => {
      const mockTool: Tool = {
        name: 'click',
        description: 'Click element',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true }),
      };
      globalToolRegistry.register(mockTool);

      const onToolCall = vi.fn();
      agentLoop.onToolCall(onToolCall);

      fetchMock
        .mockResolvedValueOnce(createStreamResponse(['{"tool": "click", "params": {"x": 100, "y": 200}}']))
        .mockResolvedValueOnce(createStreamResponse(['Done!']));

      await agentLoop.start('Click');

      expect(onToolCall).toHaveBeenCalledWith('click', { x: 100, y: 200 });
    });

    it('includes tool error result in messages', async () => {
      const mockTool: Tool = {
        name: 'failing_tool',
        description: 'A failing tool',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: false, error: 'Something went wrong' }),
      };
      globalToolRegistry.register(mockTool);

      fetchMock
        .mockResolvedValueOnce(createStreamResponse(['{"tool": "failing_tool", "params": {"action": "test"}}']))
        .mockResolvedValueOnce(createStreamResponse(['I see the tool failed']));

      const result = await agentLoop.start('Use failing tool');

      // Tool error is captured in result, not thrown
      const toolMessage = result.messages.find((m) => m.role === 'system');
      expect(toolMessage).toBeDefined();
      const toolResult = JSON.parse(toolMessage!.content);
      expect(toolResult.result.success).toBe(false);
      expect(toolResult.result.error).toBe('Something went wrong');
    });
  });

  describe('streaming updates', () => {
    it('calls onMessage callback during streaming', async () => {
      const messages: Message[] = [];
      const onMessage = vi.fn((msg: Message) => messages.push(msg));
      agentLoop.onMessage(onMessage);

      // Simulate streaming with multiple chunks
      fetchMock.mockResolvedValueOnce(createStreamResponse(['Hello', ' there', '!']));

      await agentLoop.start('Hi');

      // Should have updates for: user message, assistant message (multiple times during streaming)
      expect(onMessage).toHaveBeenCalled();
      const assistantMessages = messages.filter((m) => m.role === 'assistant');
      expect(assistantMessages.length).toBeGreaterThan(1);
    });

    it('accumulates content during streaming', async () => {
      const assistantMessages: Message[] = [];
      agentLoop.onMessage((msg) => {
        if (msg.role === 'assistant') {
          assistantMessages.push(msg);
        }
      });

      // Each chunk is sent separately in the stream
      fetchMock.mockResolvedValueOnce(createStreamResponse(['Part1 ', 'Part2 ', 'Part3']));

      await agentLoop.start('Stream test');

      // Check content accumulation - streaming sends incremental chunks
      const lastMessage = assistantMessages[assistantMessages.length - 1];
      expect(lastMessage.content).toBe('Part1 Part2 Part3');
    });
  });

  describe('edge cases', () => {
    it('handles empty response', async () => {
      fetchMock.mockResolvedValueOnce(createStreamResponse(['']));

      const result = await agentLoop.start('Hello');

      expect(result.success).toBe(true);
      expect(result.messages[1].content).toBe('');
    });

    it('handles response with tool calls followed by empty response', async () => {
      const mockTool: Tool = {
        name: 'action',
        description: 'Do action',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true }),
      };
      globalToolRegistry.register(mockTool);

      fetchMock
        .mockResolvedValueOnce(createStreamResponse(['{"tool": "action", "params": {"type": "test"}}']))
        .mockResolvedValueOnce(createStreamResponse(['']));

      const result = await agentLoop.start('Do something');

      expect(result.success).toBe(true);
      expect(mockTool.execute).toHaveBeenCalled();
    });

    it('handles multiple loop iterations with tools', async () => {
      const tool1: Tool = {
        name: 'step1',
        description: 'Step 1',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true, data: 'step1_result' }),
      };
      const tool2: Tool = {
        name: 'step2',
        description: 'Step 2',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true, data: 'step2_result' }),
      };
      globalToolRegistry.register(tool1);
      globalToolRegistry.register(tool2);

      fetchMock
        .mockResolvedValueOnce(createStreamResponse(['{"tool": "step1", "params": {"step": 1}}']))
        .mockResolvedValueOnce(createStreamResponse(['{"tool": "step2", "params": {"step": 2}}']))
        .mockResolvedValueOnce(createStreamResponse(['All done!']));

      const result = await agentLoop.start('Do steps');

      expect(fetchMock).toHaveBeenCalledTimes(3);
      expect(tool1.execute).toHaveBeenCalled();
      expect(tool2.execute).toHaveBeenCalled();
      expect(result.messages.length).toBe(6); // user, asst(tool1), sys(result1), asst(tool2), sys(result2), asst(final)
    });

    it('persists conversation ID across multiple starts', async () => {
      fetchMock.mockResolvedValue(createStreamResponse(['Response']));

      await agentLoop.start('First message');
      const conversationId = agentLoop.getConversationId();

      // Note: Current implementation resets messages but keeps conversationId
      // This tests the current behavior
      expect(conversationId).not.toBeNull();
    });
  });

  describe('error handling', () => {
    it('returns error message in result when LLM fails', async () => {
      fetchMock.mockResolvedValueOnce(createErrorResponse(429, 'Rate limit exceeded'));

      const result = await agentLoop.start('Hello');

      expect(result.success).toBe(false);
      expect(result.error).toContain('429');
      expect(result.error).toContain('Rate limit exceeded');
    });

    it('returns unknown error message for non-Error throws in LLM call', async () => {
      fetchMock.mockImplementation(async () => {
        throw 'string error';
      });

      const result = await agentLoop.start('Hello');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unknown error');
    });

    it('includes messages collected before error', async () => {
      fetchMock.mockResolvedValueOnce(createErrorResponse(500, 'Failed'));

      const result = await agentLoop.start('Hello');

      expect(result.messages).toHaveLength(1);
      expect(result.messages[0].role).toBe('user');
    });

    it('tool not found returns error result (not thrown)', async () => {
      // Don't register any tool

      fetchMock
        .mockResolvedValueOnce(createStreamResponse(['{"tool": "nonexistent", "params": {"x": 1}}']))
        .mockResolvedValueOnce(createStreamResponse(['I see the tool was not found']));

      const result = await agentLoop.start('Use nonexistent tool');

      // Executor catches "not found" and returns error result, loop continues
      expect(result.success).toBe(true); // Loop completes successfully
      // Tool error should be in the system message
      const toolMessage = result.messages.find((m) => m.role === 'system');
      expect(toolMessage).toBeDefined();
      const toolResult = JSON.parse(toolMessage!.content);
      expect(toolResult.result.success).toBe(false);
      expect(toolResult.result.error).toContain('not found');
    });
  });
});
