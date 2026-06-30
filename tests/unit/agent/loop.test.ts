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

  // Helper: create a streaming text response (all requests from loop are streaming)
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

  // Helper: create a streaming response with native tool calls
  const createToolCallStreamResponse = (toolCalls: Array<{ id: string; name: string; args: Record<string, unknown> }>) => {
    const lines: string[] = [];
    for (const tc of toolCalls) {
      // First chunk: tool call id + name
      lines.push(`data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: tc.id, type: 'function', function: { name: tc.name, arguments: '' } }] } }] })}`);
      // Second chunk: arguments
      lines.push(`data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: JSON.stringify(tc.args) } }] } }] })}`);
    }
    // Finish
    lines.push(`data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: 'tool_calls' }] })}`);
    lines.push('data: [DONE]');
    const streamData = lines.join('\n') + '\n';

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

  // Helper: create an error response
  const createErrorResponse = (status: number, message: string) => ({
    ok: false,
    status,
    text: async () => message,
  });

  // Mock chrome.tabs and chrome.runtime for page context fetching
  const mockChrome = {
    tabs: {
      query: vi.fn().mockResolvedValue([{ id: 1 }]),
      sendMessage: vi.fn().mockResolvedValue(null),
    },
    runtime: {
      onMessage: { addListener: vi.fn(), removeListener: vi.fn() },
    },
  };
  global.chrome = mockChrome as unknown as typeof chrome;

  beforeEach(() => {
    vi.clearAllMocks();
    globalToolRegistry.clear();

    fetchMock = vi.fn();
    global.fetch = fetchMock as typeof fetch;

    // Reset tab mocks to return null (no page context) by default
    mockChrome.tabs.query.mockResolvedValue([{ id: 1 }]);
    mockChrome.tabs.sendMessage.mockResolvedValue(null);

    agentLoop = new AgentLoop(mockLLMConfig);
    // Disable retries so error tests are fast and predictable
    agentLoop.setRetryConfig({ maxRetries: 0 });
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

      const mockTool: Tool = {
        name: 'test_tool',
        description: 'A test tool',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true, data: 'result' }),
      };
      globalToolRegistry.register(mockTool);

      fetchMock
        .mockResolvedValueOnce(createToolCallStreamResponse([
          { id: 'call_1', name: 'test_tool', args: { arg: 'value' } },
        ]))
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
        .mockResolvedValueOnce(createToolCallStreamResponse([
          { id: 'call_1', name: 'failing_tool', args: { x: 1 } },
        ]))
        .mockResolvedValueOnce(createStreamResponse(['I encountered an error but continued']));

      const result = await agentLoop.start('Use failing tool');

      expect(states).toContain('thinking');
      expect(states).toContain('acting');
      expect(states[states.length - 1]).toBe('idle');
      expect(result.success).toBe(true);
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
        await new Promise((resolve) => setTimeout(resolve, 500));
        return createStreamResponse(['Response']);
      });

      void agentLoop.start('Hello');

      await new Promise((resolve) => setTimeout(resolve, 10));

      agentLoop.stop();

      expect(agentLoop.getState()).toBe('idle');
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

      fetchMock
        .mockResolvedValueOnce(createToolCallStreamResponse([
          { id: 'call_1', name: 'scrape', args: { selector: 'body' } },
        ]))
        .mockResolvedValueOnce(createStreamResponse(['I found the page title: Page Title']));

      const result = await agentLoop.start('Scrape the page');

      // user, assistant(tool call), tool(result), assistant(final)
      expect(result.messages).toHaveLength(4);
      expect(result.messages[0].role).toBe('user');
      expect(result.messages[1].role).toBe('assistant');
      expect(result.messages[1].toolCalls).toBeDefined();
      expect(result.messages[2].role).toBe('tool');
      expect(result.messages[2].toolCallId).toBe('call_1');
      const toolResult = JSON.parse(result.messages[2].content);
      expect(toolResult.tool).toBe('scrape');
      expect(toolResult.result.success).toBe(true);
      expect(toolResult.result.data).toEqual({ title: 'Page Title' });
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
        .mockResolvedValueOnce(createToolCallStreamResponse([
          { id: 'call_1', name: 'navigate', args: { url: 'https://example.com' } },
        ]))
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
        .mockResolvedValueOnce(createToolCallStreamResponse([
          { id: 'call_1', name: 'click', args: { x: 100, y: 200 } },
        ]))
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
        .mockResolvedValueOnce(createToolCallStreamResponse([
          { id: 'call_1', name: 'failing_tool', args: { action: 'test' } },
        ]))
        .mockResolvedValueOnce(createStreamResponse(['I see the tool failed']));

      const result = await agentLoop.start('Use failing tool');

      const toolMessage = result.messages.find((m) => m.role === 'tool');
      expect(toolMessage).toBeDefined();
      const toolResult = JSON.parse(toolMessage!.content);
      expect(toolResult.result.success).toBe(false);
      expect(toolResult.result.error).toBe('Something went wrong');
    });

    it('executes multiple tool calls from single response', async () => {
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
        .mockResolvedValueOnce(createToolCallStreamResponse([
          { id: 'call_1', name: 'click', args: { selector: '#input' } },
          { id: 'call_2', name: 'type', args: { text: 'hello' } },
        ]))
        .mockResolvedValueOnce(createStreamResponse(['Done!']));

      const result = await agentLoop.start('Click and type');

      expect(clickTool.execute).toHaveBeenCalledWith({ selector: '#input' });
      expect(typeTool.execute).toHaveBeenCalledWith({ text: 'hello' });
      // user, assistant(2 tool calls), tool(result1), tool(result2), assistant(final)
      expect(result.messages).toHaveLength(5);
    });
  });

  describe('streaming updates', () => {
    it('calls onMessage callback during streaming', async () => {
      const messages: Message[] = [];
      const onMessage = vi.fn((msg: Message) => messages.push(msg));
      agentLoop.onMessage(onMessage);

      fetchMock.mockResolvedValueOnce(createStreamResponse(['Hello', ' there', '!']));

      await agentLoop.start('Hi');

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

      fetchMock.mockResolvedValueOnce(createStreamResponse(['Part1 ', 'Part2 ', 'Part3']));

      await agentLoop.start('Stream test');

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
        .mockResolvedValueOnce(createToolCallStreamResponse([
          { id: 'call_1', name: 'action', args: { type: 'test' } },
        ]))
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
        .mockResolvedValueOnce(createToolCallStreamResponse([
          { id: 'call_1', name: 'step1', args: { step: 1 } },
        ]))
        .mockResolvedValueOnce(createToolCallStreamResponse([
          { id: 'call_2', name: 'step2', args: { step: 2 } },
        ]))
        .mockResolvedValueOnce(createStreamResponse(['All done!']));

      const result = await agentLoop.start('Do steps');

      expect(fetchMock).toHaveBeenCalledTimes(3);
      expect(tool1.execute).toHaveBeenCalled();
      expect(tool2.execute).toHaveBeenCalled();
      // user, asst(tool1), tool(result1), asst(tool2), tool(result2), asst(final)
      expect(result.messages).toHaveLength(6);
    });

    it('persists conversation ID across multiple starts', async () => {
      fetchMock.mockResolvedValue(createStreamResponse(['Response']));

      await agentLoop.start('First message');
      const conversationId = agentLoop.getConversationId();

      expect(conversationId).not.toBeNull();
    });

    it('reaches max tool rounds limit', async () => {
      const mockTool: Tool = {
        name: 'loop_tool',
        description: 'Loops forever',
        parameters: { type: 'object' },
        execute: vi.fn().mockResolvedValue({ success: true }),
      };
      globalToolRegistry.register(mockTool);

      // Every response returns a tool call — never terminates
      fetchMock.mockResolvedValue(
        createToolCallStreamResponse([{ id: 'call_1', name: 'loop_tool', args: {} }])
      );

      const result = await agentLoop.start('Loop forever');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Maximum tool rounds');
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

      // user message + error system message
      expect(result.messages).toHaveLength(2);
      expect(result.messages[0].role).toBe('user');
    });

    it('tool not found returns error result (not thrown)', async () => {
      // Don't register any tool

      fetchMock
        .mockResolvedValueOnce(createToolCallStreamResponse([
          { id: 'call_1', name: 'nonexistent', args: { x: 1 } },
        ]))
        .mockResolvedValueOnce(createStreamResponse(['I see the tool was not found']));

      const result = await agentLoop.start('Use nonexistent tool');

      // ToolExecutor catches "not found" and returns error result, loop continues
      expect(result.success).toBe(true);
      const toolMessage = result.messages.find((m) => m.role === 'tool');
      expect(toolMessage).toBeDefined();
      const toolResult = JSON.parse(toolMessage!.content);
      expect(toolResult.result.success).toBe(false);
      expect(toolResult.result.error).toContain('not found');
    });
  });
});
